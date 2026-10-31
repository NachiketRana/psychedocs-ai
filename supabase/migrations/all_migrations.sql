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
  -- PsycheDocs Section 7 feature tables: one-time intake uploads, AI symptom
  -- chat, AI summaries/diagnostic suggestions, and clinician recommendations
  -- (tests/meds sent to the patient). Keeps the committed `doctor` naming.
  -- Reuses helpers from 20260718140000_appointment_rbac.sql:
  --   is_admin(), is_approved_doctor(), has_active_access(patient_id)

  create type public.intake_report_kind as enum ('image', 'voice', 'text');
  create type public.recommendation_kind as enum ('test', 'medication');
  create type public.recommendation_status as enum ('sent', 'acknowledged');

  -- Missing Section 7.7 helper: the patient record belongs to auth.uid()
  create or replace function public.owns_patient(target_patient_id uuid)
  returns boolean
  language sql
  security invoker
  stable
  as $$
    select exists (
      select 1 from public.patients p
      where p.id = target_patient_id
        and p.user_id = auth.uid()
    );
  $$;

  -- One-time onboarding context uploads (photos / voice / text history)
  create table public.intake_reports (
    id uuid primary key default gen_random_uuid(),
    patient_id uuid not null references public.patients (id) on delete cascade,
    kind public.intake_report_kind not null,
    url text,
    transcript text,
    created_at timestamptz not null default now(),
    constraint intake_reports_content check (url is not null or transcript is not null)
  );

  -- AI symptom chat
  create table public.ai_conversations (
    id uuid primary key default gen_random_uuid(),
    patient_id uuid not null references public.patients (id) on delete cascade,
    title text,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
  );

  create table public.ai_messages (
    id uuid primary key default gen_random_uuid(),
    conversation_id uuid not null references public.ai_conversations (id) on delete cascade,
    role text not null check (role in ('user', 'assistant')),
    content text not null,
    urgency text,
    created_at timestamptz not null default now()
  );

  -- AI-generated report summaries and diagnostic suggestions (drafts; the
  -- clinician makes the final decision)
  create table public.ai_summaries (
    id uuid primary key default gen_random_uuid(),
    patient_id uuid not null references public.patients (id) on delete cascade,
    summary text not null,
    model text,
    created_at timestamptz not null default now()
  );

  create table public.ai_diagnostic_suggestions (
    id uuid primary key default gen_random_uuid(),
    patient_id uuid not null references public.patients (id) on delete cascade,
    suggestions jsonb not null,
    model text,
    created_at timestamptz not null default now()
  );

  -- Tests / medications a clinician sends to the patient's dashboard
  create table public.clinician_recommendations (
    id uuid primary key default gen_random_uuid(),
    patient_id uuid not null references public.patients (id) on delete cascade,
    doctor_id uuid not null references public.profiles (id) on delete cascade,
    kind public.recommendation_kind not null,
    details text not null,
    status public.recommendation_status not null default 'sent',
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
  );

  create index intake_reports_patient_id_idx on public.intake_reports (patient_id);
  create index ai_conversations_patient_id_idx on public.ai_conversations (patient_id);
  create index ai_messages_conversation_id_idx on public.ai_messages (conversation_id);
  create index ai_summaries_patient_id_idx on public.ai_summaries (patient_id);
  create index ai_diagnostic_suggestions_patient_id_idx on public.ai_diagnostic_suggestions (patient_id);
  create index clinician_recommendations_patient_id_idx on public.clinician_recommendations (patient_id);
  create index clinician_recommendations_doctor_id_idx on public.clinician_recommendations (doctor_id);

  create trigger ai_conversations_updated_at
  before update on public.ai_conversations
  for each row execute function public.handle_updated_at();

  create trigger clinician_recommendations_updated_at
  before update on public.clinician_recommendations
  for each row execute function public.handle_updated_at();

  alter table public.intake_reports enable row level security;
  alter table public.ai_conversations enable row level security;
  alter table public.ai_messages enable row level security;
  alter table public.ai_summaries enable row level security;
  alter table public.ai_diagnostic_suggestions enable row level security;
  alter table public.clinician_recommendations enable row level security;

  -- intake_reports: patient inserts + reads own; doctor reads with access;
  -- no UPDATE/DELETE policies on purpose (one-time, immutable after submit)
  create policy "intake_reports_insert_own"
  on public.intake_reports for insert
  with check (public.owns_patient(patient_id));

  create policy "intake_reports_select"
  on public.intake_reports for select
  using (
    public.owns_patient(patient_id)
    or (public.is_approved_doctor() and public.has_active_access(patient_id))
    or public.is_admin()
  );

  -- ai_conversations
  create policy "ai_conversations_insert_own"
  on public.ai_conversations for insert
  with check (public.owns_patient(patient_id));

  create policy "ai_conversations_select"
  on public.ai_conversations for select
  using (
    public.owns_patient(patient_id)
    or (public.is_approved_doctor() and public.has_active_access(patient_id))
    or public.is_admin()
  );

  create policy "ai_conversations_update_own"
  on public.ai_conversations for update
  using (public.owns_patient(patient_id))
  with check (public.owns_patient(patient_id));

  -- ai_messages: gated through the parent conversation
  create policy "ai_messages_insert_own"
  on public.ai_messages for insert
  with check (
    exists (
      select 1 from public.ai_conversations c
      where c.id = conversation_id
        and public.owns_patient(c.patient_id)
    )
  );

  create policy "ai_messages_select"
  on public.ai_messages for select
  using (
    exists (
      select 1 from public.ai_conversations c
      where c.id = conversation_id
        and (
          public.owns_patient(c.patient_id)
          or (public.is_approved_doctor() and public.has_active_access(c.patient_id))
          or public.is_admin()
        )
    )
  );

  -- ai_summaries / ai_diagnostic_suggestions: readable by owner, doctor with
  -- access, admin. Written by the AI pipeline (doctor-with-access or admin via
  -- app; service-role writes bypass RLS).
  create policy "ai_summaries_select"
  on public.ai_summaries for select
  using (
    public.owns_patient(patient_id)
    or (public.is_approved_doctor() and public.has_active_access(patient_id))
    or public.is_admin()
  );

  create policy "ai_summaries_insert"
  on public.ai_summaries for insert
  with check (
    (public.is_approved_doctor() and public.has_active_access(patient_id))
    or public.is_admin()
  );

  create policy "ai_diagnostic_suggestions_select"
  on public.ai_diagnostic_suggestions for select
  using (
    public.owns_patient(patient_id)
    or (public.is_approved_doctor() and public.has_active_access(patient_id))
    or public.is_admin()
  );

  create policy "ai_diagnostic_suggestions_insert"
  on public.ai_diagnostic_suggestions for insert
  with check (
    (public.is_approved_doctor() and public.has_active_access(patient_id))
    or public.is_admin()
  );

  -- clinician_recommendations
  create policy "clinician_recommendations_insert_doctor"
  on public.clinician_recommendations for insert
  with check (
    doctor_id = auth.uid()
    and public.is_approved_doctor()
    and public.has_active_access(patient_id)
  );

  create policy "clinician_recommendations_select"
  on public.clinician_recommendations for select
  using (
    public.owns_patient(patient_id)
    or doctor_id = auth.uid()
    or public.is_admin()
  );

  create policy "clinician_recommendations_update_doctor"
  on public.clinician_recommendations for update
  using (doctor_id = auth.uid())
  with check (doctor_id = auth.uid());

  -- Gap fixes on existing tables ------------------------------------------------

  -- Patients must be able to discover approved doctors to book appointments.
  create policy "profiles_select_approved_doctors"
  on public.profiles for select
  using (role = 'doctor' and doctor_status = 'approved');

  -- Section 7.2: patient may update (cancel) their own appointment. The app
  -- layer restricts patients to setting status = 'cancelled'.
  create policy "appointments_update_own_patient"
  on public.appointments for update
  using (
    exists (
      select 1 from public.patients p
      where p.id = appointments.patient_id
        and p.user_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.patients p
      where p.id = appointments.patient_id
        and p.user_id = auth.uid()
    )
  );
  -- Hardening per Supabase security advisors:
  -- 1) Pin search_path on all helper/trigger functions.
  -- 2) Trigger functions must not be callable through the /rest/v1/rpc API.

  alter function public.handle_updated_at() set search_path = public;
  alter function public.is_admin() set search_path = public;
  alter function public.is_approved_doctor() set search_path = public;
  alter function public.has_active_access(uuid) set search_path = public;
  alter function public.owns_patient(uuid) set search_path = public;

  revoke execute on function public.handle_new_user() from anon, authenticated, public;
  revoke execute on function public.grant_access_on_appointment() from anon, authenticated, public;
  revoke execute on function public.handle_updated_at() from anon, authenticated, public;
  -- Run once in Supabase Dashboard → SQL Editor if login loops after signup.
  -- Fixes auth users that exist without profile/patient rows.

  -- 1) Backfill missing rows for existing accounts
  insert into public.profiles (id, full_name, role)
  select u.id,
    coalesce(u.raw_user_meta_data->>'full_name', split_part(u.email, '@', 1)),
    'patient'
  from auth.users u
  left join public.profiles p on p.id = u.id
  where p.id is null;

  insert into public.patients (user_id, display_name)
  select u.id,
    coalesce(u.raw_user_meta_data->>'full_name', split_part(u.email, '@', 1))
  from auth.users u
  left join public.patients pt on pt.user_id = u.id
  where pt.id is null;

  -- 2) Self-healing RPC for future edge cases (called automatically on login)
  create or replace function public.ensure_user_profile()
  returns void
  language plpgsql
  security definer
  set search_path = public
  as $$
  declare
    uid uuid := auth.uid();
    display text;
  begin
    if uid is null then
      return;
    end if;

    select coalesce(
      (select raw_user_meta_data ->> 'full_name' from auth.users where id = uid),
      split_part((select email from auth.users where id = uid), '@', 1),
      'User'
    ) into display;

    insert into public.profiles (id, full_name, role)
    values (uid, display, 'patient')
    on conflict (id) do nothing;

    insert into public.patients (user_id, display_name)
    values (uid, display)
    on conflict (user_id) do nothing;
  end;
  $$;

  revoke all on function public.ensure_user_profile() from public;
  grant execute on function public.ensure_user_profile() to authenticated;
