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
