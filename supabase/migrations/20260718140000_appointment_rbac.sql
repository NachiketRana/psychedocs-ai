-- PsycheDocs RBAC: appointment-gated access model
-- Roles: patient (default), doctor (proof + admin approval required), admin
-- Access model: a doctor can read a patient's record only while an active
-- care_access row exists. That row is created automatically on the first
-- appointment and stays active until the patient (or admin) revokes it.
-- PHI tables (documents, ai_reports, psychometric_scores, etc.) are deferred.

create type public.app_role as enum ('patient', 'doctor', 'admin');
create type public.doctor_status as enum ('not_applicable', 'pending', 'approved', 'rejected');
create type public.appointment_status as enum ('scheduled', 'completed', 'cancelled', 'no_show');
create type public.access_status as enum ('active', 'revoked');

-- Identity + role
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text,
  role public.app_role not null default 'patient',
  doctor_status public.doctor_status not null default 'not_applicable',
  specialization text,
  license_number text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Doctor proof-of-license submissions, reviewed by admin
create table public.doctor_verifications (
  id uuid primary key default gen_random_uuid(),
  doctor_id uuid not null references public.profiles (id) on delete cascade,
  license_document_url text not null,
  id_proof_url text not null,
  license_number text not null,
  submitted_at timestamptz not null default now(),
  status public.doctor_status not null default 'pending',
  reviewed_by uuid references public.profiles (id),
  reviewed_at timestamptz,
  rejection_reason text
);

-- Every user (patient role) gets a patient record for scheduling/access
create table public.patients (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users (id) on delete cascade,
  display_name text not null,
  date_of_birth date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.appointments (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references public.patients (id) on delete cascade,
  doctor_id uuid not null references public.profiles (id) on delete cascade,
  scheduled_at timestamptz not null,
  status public.appointment_status not null default 'scheduled',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Access grant. One row per (patient, doctor) pair.
create table public.care_access (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references public.patients (id) on delete cascade,
  doctor_id uuid not null references public.profiles (id) on delete cascade,
  status public.access_status not null default 'active',
  source_appointment_id uuid references public.appointments (id),
  granted_at timestamptz not null default now(),
  revoked_at timestamptz,
  revoked_by uuid references public.profiles (id),
  unique (patient_id, doctor_id)
);

create index profiles_role_idx on public.profiles (role);
create index doctor_verifications_doctor_id_idx on public.doctor_verifications (doctor_id);
create index doctor_verifications_status_idx on public.doctor_verifications (status);
create index patients_user_id_idx on public.patients (user_id);
create index appointments_patient_id_idx on public.appointments (patient_id);
create index appointments_doctor_id_idx on public.appointments (doctor_id);
create index care_access_patient_id_idx on public.care_access (patient_id);
create index care_access_doctor_id_idx on public.care_access (doctor_id);
create index care_access_status_idx on public.care_access (status);

-- updated_at maintenance
create or replace function public.handle_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger profiles_updated_at
before update on public.profiles
for each row execute function public.handle_updated_at();

create trigger patients_updated_at
before update on public.patients
for each row execute function public.handle_updated_at();

create trigger appointments_updated_at
before update on public.appointments
for each row execute function public.handle_updated_at();

-- New auth users always start as patients with a linked patient record
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', split_part(new.email, '@', 1)),
    'patient'
  );

  insert into public.patients (user_id, display_name)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', split_part(new.email, '@', 1))
  );

  return new;
end;
$$;

create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

-- Auto-grant access on first appointment. Does NOT reactivate a revoked
-- grant automatically -- the patient must explicitly restore it.
create or replace function public.grant_access_on_appointment()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.care_access (patient_id, doctor_id, source_appointment_id, status)
  values (new.patient_id, new.doctor_id, new.id, 'active')
  on conflict (patient_id, doctor_id) do nothing;
  return new;
end;
$$;

create trigger on_appointment_created
after insert on public.appointments
for each row execute function public.grant_access_on_appointment();

-- Reusable RLS predicates
create or replace function public.is_admin()
returns boolean
language sql
security invoker
stable
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.role = 'admin'
  );
$$;

create or replace function public.is_approved_doctor()
returns boolean
language sql
security invoker
stable
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = auth.uid()
      and p.role = 'doctor'
      and p.doctor_status = 'approved'
  );
$$;

create or replace function public.has_active_access(target_patient_id uuid)
returns boolean
language sql
security invoker
stable
as $$
  select exists (
    select 1 from public.care_access ca
    where ca.patient_id = target_patient_id
      and ca.doctor_id = auth.uid()
      and ca.status = 'active'
  );
$$;

alter table public.profiles enable row level security;
alter table public.doctor_verifications enable row level security;
alter table public.patients enable row level security;
alter table public.appointments enable row level security;
alter table public.care_access enable row level security;

-- profiles
create policy "profiles_select_own"
on public.profiles for select
using (auth.uid() = id);

create policy "profiles_select_by_active_doctor"
on public.profiles for select
using (
  exists (
    select 1 from public.patients p
    where p.user_id = profiles.id
      and public.has_active_access(p.id)
  )
);

create policy "profiles_select_admin"
on public.profiles for select
using (public.is_admin());

create policy "profiles_update_own"
on public.profiles for update
using (auth.uid() = id)
with check (auth.uid() = id);

create policy "profiles_admin_all"
on public.profiles for all
using (public.is_admin());

-- doctor_verifications
create policy "doctor_verifications_select_own"
on public.doctor_verifications for select
using (doctor_id = auth.uid());

create policy "doctor_verifications_insert_own"
on public.doctor_verifications for insert
with check (doctor_id = auth.uid());

create policy "doctor_verifications_admin_all"
on public.doctor_verifications for all
using (public.is_admin());

-- patients
create policy "patients_select_own"
on public.patients for select
using (user_id = auth.uid());

create policy "patients_update_own"
on public.patients for update
using (user_id = auth.uid())
with check (user_id = auth.uid());

create policy "patients_select_by_active_doctor"
on public.patients for select
using (public.has_active_access(patients.id));

create policy "patients_admin_all"
on public.patients for all
using (public.is_admin());

-- appointments
create policy "appointments_select_own_patient"
on public.appointments for select
using (
  exists (
    select 1 from public.patients p
    where p.id = appointments.patient_id
      and p.user_id = auth.uid()
  )
);

create policy "appointments_insert_own_patient"
on public.appointments for insert
with check (
  exists (
    select 1 from public.patients p
    where p.id = appointments.patient_id
      and p.user_id = auth.uid()
  )
);

create policy "appointments_select_own_doctor"
on public.appointments for select
using (doctor_id = auth.uid());

create policy "appointments_update_own_doctor"
on public.appointments for update
using (doctor_id = auth.uid());

create policy "appointments_admin_all"
on public.appointments for all
using (public.is_admin());

-- care_access
create policy "care_access_select_own_patient"
on public.care_access for select
using (
  exists (
    select 1 from public.patients p
    where p.id = care_access.patient_id
      and p.user_id = auth.uid()
  )
);

create policy "care_access_select_own_doctor"
on public.care_access for select
using (doctor_id = auth.uid());

-- Only the patient (or admin, via the admin_all policy) can change access.
create policy "care_access_update_own_patient"
on public.care_access for update
using (
  exists (
    select 1 from public.patients p
    where p.id = care_access.patient_id
      and p.user_id = auth.uid()
  )
)
with check (
  exists (
    select 1 from public.patients p
    where p.id = care_access.patient_id
      and p.user_id = auth.uid()
  )
);

create policy "care_access_admin_all"
on public.care_access for all
using (public.is_admin());

-- Bootstrap helper: promote the first admin manually after signup
-- update public.profiles set role = 'admin' where id = '<your-user-uuid>';
