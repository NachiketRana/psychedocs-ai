# 🧠 PsycheDocs AI

<div align="center">

![Next.js 16](https://img.shields.io/badge/Next.js%2016-Turbopack-black?style=for-the-badge&logo=next.js)
![TypeScript](https://img.shields.io/badge/TypeScript-5.x-blue?style=for-the-badge&logo=typescript)
![LangGraph](https://img.shields.io/badge/LangGraph-Multi--Agent-orange?style=for-the-badge)
![Supabase](https://img.shields.io/badge/Supabase-Postgres%20%26%20RLS-3ECF8E?style=for-the-badge&logo=supabase)
![Status](https://img.shields.io/badge/Status-Production%20Ready-success?style=for-the-badge)

**An enterprise-grade, privacy-first psychiatric clinical intake and multi-agent AI orchestration platform.**

[Architecture Blueprint](./PROJECT_BLUEPRINT.md) • [Getting Started](#-getting-started) • [Features](#-core-features) • [Security & RBAC](#-security--rbac)

</div>

---

## 📸 Interface Preview

<div align="center">

### Authentication & Glassmorphic Experience
| Sign In Portal | Account Registration |
| :---: | :---: |
| ![Sign In](./public/screenshots/login.png) | ![Sign Up](./public/screenshots/signup.png) |

| Clinician Verification Application | Role-Based Access Gatekeeper |
| :---: | :---: |
| ![Clinician Application](./public/screenshots/apply.png) | ![Access Denied](./public/screenshots/unauthorized.png) |

</div>

---

## 🌟 Core Features

- **🤖 LangGraph Multi-Agent Orchestrator**:
  - **Supervisor Router**: Dynamically classifies patient inquiries and routes them to targeted medical subspecialists.
  - **Specialist Personas**: Subgraphs for Adult Psychiatry, Child & Adolescent Psychiatry, Addiction Psychiatry, and Emergency Safety.
  - **Source Grounding**: Automatically retrieves peer-reviewed guidelines from **Exa AI** and attaches inline `[n]` citations.
  - **Clinical Synthesis**: Fuses multi-specialist evaluations into a single coherent, non-repetitive clinical assessment.
- **🛡️ Appointment-Gated Consent (`care_access`)**:
  - Enforces healthcare data boundaries at the database engine level via **PostgreSQL Row Level Security (RLS)**.
  - Clinicians can only inspect patient histories if the patient has booked an appointment, and patients can revoke consent with a single click.
- **📊 Psychometric Assessment Engine**:
  - Built-in scoring for standardized clinical instruments: **PHQ-9** (depression), **GAD-7** (anxiety), **PCL-5** (PTSD), and **AUDIT-C** (alcohol use).
  - Deterministic evaluation of critical indicators (e.g. PHQ-9 Item 9 suicidality triggers).
- **🚨 Real-Time Crisis Escalation**:
  - Implements **C-SSRS** (Columbia-Suicide Severity Rating Scale) detection triggers.
  - Automatically raises emergency banners, logs escalation events, and provides crisis hotline contacts.
- **📁 Multi-Modal Medical Asset Ingestion**:
  - Secure clinical document and audio transcript storage backed by **Cloudinary**.
  - Signed URL delivery and automated health monitoring.

---

## 🏗️ Architecture Blueprint

```mermaid
graph TB
    subgraph Client ["Client Presentation Layer (Next.js 16 Turbopack)"]
        Patient["Patient Portal<br/>(/dashboard, /chat, /onboarding)"]
        Doctor["Clinician Portal<br/>(/clinician, /patients, /recommendations)"]
        Admin["Admin Operations<br/>(/admin, /admin/clinicians)"]
    end

    subgraph Security ["Edge Security & Middleware"]
        Proxy["Next.js Proxy Middleware<br/>(@supabase/ssr cookie validation)"]
        RBAC["Role Guard<br/>(Patient | Doctor | Admin)"]
    end

    subgraph LangGraph ["LangGraph Multi-Agent Engine"]
        Supervisor["Supervisor Router"]
        Adult["Adult Psychiatry"]
        Adolescent["Child & Adolescent"]
        Addiction["Addiction Psychiatry"]
        Emergency["Emergency Safety Officer"]
        Synthesizer["Clinical Synthesizer"]
    end

    subgraph Integrations ["Specialist Tools & APIs"]
        Exa["Exa AI Medical Search"]
        Scoring["Psychometric Engine (PHQ-9/GAD-7)"]
        Cloudinary["Cloudinary Medical Assets"]
    end

    subgraph DB ["Database & RLS (Supabase / Postgres)"]
        Profiles["public.profiles"]
        Appointments["public.appointments"]
        CareAccess["public.care_access (Gating)"]
        Conversations["public.ai_conversations"]
    end

    Client --> Proxy --> RBAC
    Patient -->|AI Consultation| Supervisor
    Supervisor --> Adult & Adolescent & Addiction & Emergency
    Adult & Adolescent & Addiction & Emergency --> Integrations
    Adult & Adolescent & Addiction & Emergency --> Synthesizer
    Synthesizer --> DB
    RBAC --> DB
```

---

## 🔒 Security & RBAC

Access permissions are enforced strictly at the database level using PostgreSQL Row Level Security:

| Role | Default Status | Accessible Routes | Permitted Data Scope |
| :--- | :--- | :--- | :--- |
| **Patient** | Active on signup | `/dashboard`, `/chat`, `/onboarding`, `/appointments`, `/my-doctors` | Own medical profile, intake reports, and AI consultation logs only. |
| **Doctor** | Pending approval | `/clinician`, `/clinician/patients`, `/clinician/appointments` | Patients who have granted active `care_access` consent. |
| **Admin** | Manual assignment | `/admin`, `/admin/clinicians` | Platform telemetry, analytics, and doctor credential approvals. |

---

## 🚀 Getting Started

### 1. Prerequisites
- **Node.js**: v18+ (Node.js 20+ recommended)
- **Supabase**: Free cloud database project (or local instance)
- **API Keys** *(Optional for AI triage)*: [Exa AI](https://exa.ai) and [Cloudinary](https://cloudinary.com)

### 2. Installation
```bash
# Clone the repository
git clone https://github.com/NachiketRana/psychedocs-ai.git
cd psychedocs-ai

# Install dependencies
npm install
```

### 3. Environment Variables
Copy `.env.example` to `.env.local` and add your project credentials:
```bash
cp .env.example .env.local
```

```env
# Cloudinary (Medical Asset Storage)
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret

# Supabase (Database & Authentication)
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key

# Exa AI (Medical Guidelines Retrieval)
EXA_API_KEY=your_exa_api_key

# Cursor LLM (Multi-Agent Cloud Agent SDK)
CURSOR_API_KEY=your_cursor_api_key
CURSOR_MODEL_ID=composer-2.5
```

### 4. Database Setup
1. In your Supabase dashboard, open the **SQL Editor**.
2. Open [`supabase/migrations/all_migrations.sql`](./supabase/migrations/all_migrations.sql).
3. Paste the contents and click **Run**.
4. In **Authentication → URL Configuration**, add `http://localhost:3000/api/auth/callback` to **Redirect URLs**.

### 5. Verify Installation
Run the automated verification suite to confirm database and tool integrity:
```bash
# Verify database connection and RLS posture
npx tsx scripts/test-supabase.ts

# Verify specialist tools, Exa retrieval, and psychometric scoring
npx tsx scripts/test-tools.ts

# Validate TypeScript type compilation across the entire project
npx tsc --noEmit
```

### 6. Start the App
```bash
npm run dev
```
Open **[http://localhost:3000](http://localhost:3000)** in your browser.

---

## 📁 Repository Overview

For an in-depth architectural breakdown and step-by-step implementation notes, read the [Complete Architecture Blueprint](./PROJECT_BLUEPRINT.md).

```
psychedocs-ai/
├── app/                    # Next.js 16 App Router (Patient, Clinician, Admin portals)
├── components/             # Glassmorphic UI design system and clinical cards
├── lib/
│   ├── auth/               # RBAC policies and route permission definitions
│   ├── langgraph/          # Multi-agent orchestrator, specialists & tool registry
│   ├── exa/                # Medical guideline search client
│   ├── cloudinary/         # Medical asset intake client
│   └── supabase/           # Server, client & edge middleware session handlers
├── public/screenshots/     # UI preview captures
├── scripts/                # Automated verification and testing harnesses
└── supabase/migrations/    # Consolidated PostgreSQL migrations & RLS policies
```

---

## ⚖️ Clinical Disclaimer

PsycheDocs AI is a clinical decision-support and intake triaging research platform. It does not provide medical diagnosis, prescription treatment, or emergency intervention. In situations involving acute risk of self-harm, users are directed to contact certified emergency services (988 in the US/Canada or local equivalents).

---

## 📄 License

This project is licensed under the MIT License.
