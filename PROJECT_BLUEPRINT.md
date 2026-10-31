# PsycheDocs AI: Architecture Blueprint & Implementation Guide

> An enterprise-grade, privacy-first psychiatric clinical intake and multi-agent AI orchestration platform built with Next.js 16 (App Router & Turbopack), Supabase (PostgreSQL + RLS), LangGraph multi-agent coordination, Exa AI medical search, and Cloudinary.

---

## 1. System Architecture & High-Level Design

PsycheDocs AI bridges the gap between patient self-reporting and clinical decision-making. It provides an intelligent, source-grounded triage pipeline while enforcing strict healthcare-grade access boundaries.

```mermaid
graph TB
    subgraph ClientLayer ["1. Client & Presentation Layer (Next.js 16)"]
        PatientPortal["Patient Portal<br/>(/dashboard, /chat, /onboarding, /appointments)"]
        ClinicianPortal["Clinician Portal<br/>(/clinician, /patients, /recommendations)"]
        AdminPortal["Admin Management<br/>(/admin, /admin/clinicians)"]
    end

    subgraph SecurityLayer ["2. Edge Security & Middleware"]
        MW["Next.js Proxy / Middleware<br/>(Role verification & Session refresh)"]
        RBAC["Role-Based Access Control<br/>(Patient | Doctor | Admin)"]
    end

    subgraph OrchestrationLayer ["3. LangGraph Multi-Agent Engine"]
        Supervisor["Supervisor Router Agent"]
        Specialist1["Adult Psychiatry Specialist"]
        Specialist2["Child & Adolescent Specialist"]
        Specialist3["Addiction Specialist"]
        Specialist4["Emergency & Risk Officer (C-SSRS)"]
        Synthesizer["Clinical Finding Synthesizer"]
    end

    subgraph ToolingLayer ["4. Specialist Tools & Integrations"]
        ExaTool["Exa AI Clinical Knowledge Retrieval"]
        PsychTool["Psychometric Scoring Engine (PHQ-9, GAD-7)"]
        CloudinaryTool["Cloudinary Medical Asset Handling"]
        CitationTool["Source-to-Claim Citation Matcher"]
    end

    subgraph DataLayer ["5. Database & Security Layer (Supabase / PostgreSQL)"]
        ProfilesTable["public.profiles"]
        AppointmentsTable["public.appointments"]
        CareAccessTable["public.care_access (Appointment Gating)"]
        AITable["public.ai_conversations & intake_reports"]
        RLS["Row Level Security (RLS Policies)"]
    end

    ClientLayer --> MW --> RBAC
    PatientPortal -->|AI Symptom Triage| OrchestrationLayer
    Supervisor --> Specialist1 & Specialist2 & Specialist3 & Specialist4
    Specialist1 & Specialist2 & Specialist3 & Specialist4 --> ToolingLayer
    Specialist1 & Specialist2 & Specialist3 & Specialist4 --> Synthesizer
    Synthesizer --> AITable
    RBAC --> DataLayer
    DataLayer --> RLS
```

---

## 2. Complete Project File Structure

```
psychedocs-ai/
├── app/                                 # Next.js 16 App Router (Routes & Views)
│   ├── (admin)/                         # Administrator Route Group (Admin RBAC required)
│   │   ├── admin/
│   │   │   ├── clinicians/page.tsx      # Doctor verification & credential approval queue
│   │   │   └── page.tsx                 # Platform operations & intake telemetry dashboard
│   │   └── layout.tsx                   # Admin shell with strict role gating
│   ├── (auth)/                          # Authentication Routes (Public access)
│   │   ├── apply/page.tsx               # Clinician registration & license submission
│   │   ├── login/page.tsx               # Multi-role authentication sign-in
│   │   ├── signup/page.tsx              # Patient onboarding registration
│   │   ├── unauthorized/page.tsx        # 403 Access Denied fallback screen
│   │   └── layout.tsx                   # Centered glassmorphic card container
│   ├── (clinician)/                     # Clinician Portal (Doctor RBAC & Approval required)
│   │   ├── clinician/
│   │   │   ├── appointments/page.tsx    # Appointment scheduling & status tracking
│   │   │   ├── patients/
│   │   │   │   ├── [patientId]/page.tsx # Deep-dive patient clinical history & AI intake logs
│   │   │   │   └── page.tsx             # Approved patients directory (gated by care_access)
│   │   │   ├── pending/page.tsx         # Awaiting administrative verification screen
│   │   │   ├── recommendations/page.tsx # Prescribe lab tests and psychiatric recommendations
│   │   │   └── page.tsx                 # Clinician intake triage & active crisis queue
│   │   └── layout.tsx                   # Clinician navigation shell
│   ├── (patient)/                       # Patient Portal (Patient RBAC)
│   │   ├── appointments/page.tsx        # Doctor appointment booking & upcoming visits
│   │   ├── chat/page.tsx                # AI Symptom Triage with live crisis banner
│   │   ├── dashboard/page.tsx           # Patient central hub (recommendations & care status)
│   │   ├── my-doctors/page.tsx          # Care access management & consent revocation
│   │   ├── onboarding/page.tsx          # Clinical intake questionnaire (PHQ-9/GAD-7)
│   │   ├── recommendations/page.tsx     # Prescribed clinician care plans
│   │   └── layout.tsx                   # Patient layout with emergency crisis banner
│   ├── api/                             # Secure Server-Side REST Endpoints
│   │   ├── admin/                       # Doctor approval & system analytics APIs
│   │   ├── appointments/                # Appointment creation, cancellation & status
│   │   ├── auth/                        # Supabase auth session callbacks & signout
│   │   ├── care-access/                 # Patient consent revocation handler
│   │   ├── chat/                        # Multi-agent streaming orchestrator API
│   │   ├── clinician/                   # Doctor application & patient intake lookup
│   │   ├── intake-reports/              # Clinical intake upload endpoint
│   │   ├── onboarding/                  # Multi-step intake question submission
│   │   └── recommendations/             # Clinician recommendation dispatch
│   ├── globals.css                      # Modern dark-mode styling tokens & micro-animations
│   ├── layout.tsx                       # Root layout with font optimization & toast provider
│   └── page.tsx                         # Landing presentation & role-aware redirector
│
├── components/                          # Modular UI Components & Primitives
│   ├── admin/                           # Admin review cards and approval buttons
│   ├── clinician/                       # Doctor appointment toggles and recommendation forms
│   ├── patient/                         # Chat panels, booking modals, and consent triggers
│   ├── ui/                              # Design primitives (Button, Table, Select, Skeleton, Tabs)
│   └── morph-background.tsx             # Ambient animated glassmorphic background
│
├── lib/                                 # Business Logic, Integrations & Multi-Agent Core
│   ├── auth/                            # RBAC role definitions and route permission maps
│   ├── cloudinary/                      # Medical document upload & signed URL generation
│   ├── cursor/                          # Cloud Agent prompt invocation client
│   ├── exa/                             # Exa AI medical guidelines retrieval client
│   ├── langgraph/                       # Multi-Agent Orchestrator
│   │   ├── orchestrator/
│   │   │   ├── graph.ts                 # StateGraph supervisor router & fan-out pipeline
│   │   │   ├── specialists.ts           # Personas (Adult, Child, Addiction, Emergency)
│   │   │   └── index.ts                 # Unified orchestrator interface
│   │   └── tools/                       # Specialist Tool Registry
│   │       ├── chat.ts                  # Intake grounding & conversation memory retrieval
│   │       ├── clinician.ts             # Doctor availability & citation grounding
│   │       ├── cloudinary.ts            # Medical asset intake & health check
│   │       ├── infra.ts                 # Telemetry, audit logging & rate limiting
│   │       ├── ingestion.ts             # Psychometric scoring & C-SSRS risk detection
│   │       ├── medical.ts               # Exa guidelines lookup & symptom extraction
│   │       ├── shared.ts                # Safe tool wrappers & error formatters
│   │       └── index.ts                 # Unified tool export
│   └── supabase/                        # Database Connection & Authentication Clients
│       ├── client.ts                    # Browser-side Supabase client
│       ├── config.ts                    # URL sanitization and configuration guard
│       ├── middleware.ts                # Edge session synchronization handler
│       └── server.ts                    # Server Component Supabase client (cookie-based)
│
├── public/                              # Brand icons, SVGs, and static assets
├── scripts/                             # Independent Verification & Testing Harnesses
│   ├── test-orchestrator.ts             # End-to-end multi-agent clinical pipeline test
│   ├── test-supabase.ts                 # Database reachability & RLS security posture test
│   └── test-tools.ts                    # Deterministic tool and API smoke test
│
├── supabase/                            # Database Schemas & Migrations
│   └── migrations/
│       ├── 20260718140000_appointment_rbac.sql    # Core tables, RBAC, and care-access gating
│       ├── 20260718153000_section7_features.sql   # Intake reports, AI logs, and suggestions
│       ├── 20260718160000_security_hardening.sql  # search_path pinning & RPC privilege revocation
│       ├── 20260720000000_ensure_user_profile.sql # Self-healing auth sync RPC function
│       └── all_migrations.sql                     # Single consolidated setup script
│
├── middleware.ts                        # Edge proxy protecting routes by user role
├── next.config.ts                       # Next.js config with Turbopack external package rules
└── tsconfig.json                        # Strict TypeScript configuration
```

---

## 3. How We Planned and Built It (Step-by-Step)

The project was executed through a disciplined 7-step engineering roadmap:

### Step 1: Core Foundation & Database Schema
- **Objective**: Design the relational healthcare model with strict Row Level Security (RLS).
- **Key Tables**:
  - `profiles`: Connected 1:1 with `auth.users` with enums for `role` (`patient`, `doctor`, `admin`) and `doctor_status` (`pending`, `approved`, `rejected`).
  - `patients`: Clinical record identity.
  - `appointments`: Booking schedule between patients and clinicians.
  - `care_access`: **The core security mechanism**. A doctor can only read a patient's medical history if an active `care_access` row exists. This row is automatically created upon an appointment and can be revoked by the patient at any time.

### Step 2: Edge Session & Authentication Middleware
- **Objective**: Prevent unauthorized route access without layout flicker.
- Built [middleware.ts](file:///c:/Users/nachi/OneDrive/Desktop/psychedocs-ai/middleware.ts) using `@supabase/ssr` cookies:
  - Validates JWT tokens on the fly.
  - Intercepts requests and enforces role routing (`/admin` only for admins, `/clinician` only for approved doctors, `/dashboard` for patients).
  - Unapproved doctors are redirected to `/clinician/pending`.

### Step 3: Self-Healing Profile Synchronization
- **Challenge**: Race conditions when users sign up via Supabase Auth before application profiles are committed.
- **Solution**: Implemented the PostgreSQL stored procedure `ensure_user_profile()` running with `SECURITY DEFINER`. On user authentication, the system automatically provisions and repairs any missing profile rows.

### Step 4: Glassmorphic UI Primitives & Design System
- Built accessible design components without heavy third-party UI overhead:
  - Reusable data tables, tabs, loading skeletons, modal dialogs, and ambient backgrounds.
  - Responsive dark-mode styling tokens with curated color palettes.

### Step 5: Patient Experience & Clinical Intake Portal
- Developed the patient application flow:
  - **Intake Flow**: Multi-step medical history questionnaire calculating psychometric scores (PHQ-9 depression, GAD-7 anxiety).
  - **AI Consultation**: Interactive chat interface with real-time crisis detection indicators.
  - **Care Access Management**: Allows patients to view which doctors currently have access to their records and revoke consent with a single click.

### Step 6: Clinician & Administrator Portals
- **Clinician Dashboard**:
  - Doctor intake queue prioritizing patients flagged with urgent risk signals.
  - Deep-dive patient charts displaying past AI summaries, intake logs, and session notes.
  - Dispatch tool for prescribing lab tests or medication recommendations.
- **Admin Dashboard**:
  - Verification queue to review medical licenses, ID proofs, and credential applications.

### Step 7: LangGraph Multi-Agent Orchestrator & Specialist Tools
- **StateGraph Architecture**:
  - **Supervisor Router**: Inspects the user's inquiry and classifies which medical specialties are relevant.
  - **Specialist Personas**: Adult Psychiatry, Child/Adolescent Psychiatry, Addiction Psychiatry, and Emergency Safety.
  - **Evidence Grounding**: Specialist agents call **Exa AI** to retrieve clinical guidelines and attach verified inline citations.
  - **Synthesis**: Combines multiple specialist perspectives into a single unified clinical report.

---

## 4. Key Architectural Patterns & Security

### Healthcare-Grade Access Control (RLS)
Security is enforced by PostgreSQL database policies rather than frontend `if/else` checks:
```sql
-- Example: A doctor can only read a patient's record if active consent exists
create policy "patients_select_by_active_doctor"
on public.patients for select
using (
  exists (
    select 1 from public.care_access ca
    where ca.patient_id = patients.id
      and ca.doctor_id = auth.uid()
      and ca.status = 'active'
  )
);
```

### LangGraph Multi-Agent Fan-Out
Rather than relying on a single generic LLM prompt, the system fans out queries using LangGraph conditional edges:
```ts
// Evaluates query and executes targeted subgraphs concurrently
export const medicalOrchestrator = new StateGraph(OrchestratorState)
  .addNode("classify", classifyQuery)
  .addNode("specialist", runSpecialist)
  .addNode("synthesize", synthesizeFindings)
  .addEdge(START, "classify")
  .addConditionalEdges("classify", routeToSpecialists, ["specialist"])
  .addEdge("specialist", "synthesize")
  .addEdge("synthesize", END)
  .compile();
```

---

## 5. How to Replicate and Run the Project

### Prerequisites
- Node.js 18+ (Node 20+ recommended)
- A Supabase project (Free tier works)
- (Optional) Exa AI key for clinical search & Cloudinary for document uploads

### Setup Steps
1. **Clone & Install**:
   ```bash
   git clone <repository-url>
   cd psychedocs-ai
   npm install
   ```

2. **Configure Environment Variables**:
   Create a `.env.local` file using dummy placeholders:
   ```env
   # Storage (Cloudinary)
   CLOUDINARY_CLOUD_NAME=your_cloud_name
   CLOUDINARY_API_KEY=your_cloudinary_api_key
   CLOUDINARY_API_SECRET=your_cloudinary_api_secret

   # Database & Authentication (Supabase)
   NEXT_PUBLIC_SUPABASE_URL=https://your-project-id.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_jwt_key

   # Medical Knowledge Retrieval (Exa AI)
   EXA_API_KEY=your_exa_api_key

   # LLM Orchestrator
   CURSOR_API_KEY=your_cursor_or_llm_key
   CURSOR_MODEL_ID=composer-2.5
   ```

3. **Initialize Database**:
   - Open Supabase **SQL Editor**.
   - Copy and run `supabase/migrations/all_migrations.sql`.

4. **Verify System Integrity**:
   ```bash
   # Test database reachability & RLS posture
   npx tsx scripts/test-supabase.ts

   # Test specialist tools & scoring engines
   npx tsx scripts/test-tools.ts

   # Confirm zero TypeScript compilation errors
   npx tsc --noEmit
   ```

5. **Start Development Server**:
   ```bash
   npm run dev
   ```
   Open **http://localhost:3000** in your browser.
