# Kakehashi Bridge — Cross-Border Multi-Portal Recruitment Ecosystem

> **Production Architecture Case Study & Runnable Synthetic Multi-Portal Stack**  
> **NDA Notice:** All client trademarks, production credentials, employer records, and personal candidate information have been replaced with **Kakehashi Bridge** (*株式会社カケハシブリッジ* — `kakehashi-bridge.example`), powered by a **synthetic in-memory Nitro Dummy Backend** (`server/api/**`) for safe local verification by hiring reviewers.

---

## Executive Overview

**Kakehashi Bridge** connects international skilled talent (Indonesia, Vietnam, China, and global locales) with Japanese employers across **three tightly coupled portals** backed by shared tenant-isolation and placement-pipeline logic:

1. **Candidate Portal (`/` · `/job-lists` · `/applied-job` · `/why-kakehashi` · `/profile`)**  
   - **5-language i18n** (`en`, `ja`, `id`, `vi`, `zh`) with safe local geolocation locale initialization (`/api/geo`).  
   - Searchable job directory with JLPT proficiency matching, CV generator & upload stubs, scheduled Jitsi video interview slots, and application status timeline.
2. **Corporate Employer Portal (`/employer`)**  
   - Multi-tenant organization switcher (*Mirai Precision Mfg.*, *Aoi Elder Care Group*, *Setouchi Smart Logistics*).  
   - Organization-scoped applicant pipeline progression (`submitted -> screening -> interview -> offer -> placed`) and new requisition creation (`pending_review`).  
   - Built-in **Cross-Tenant 403 Security Attack Simulator** demonstrating `authorizeApplicationAccess` blocking cross-organization reads/writes.
3. **Admin Operations Console (`/admin`)**  
   - Cross-tenant employer job requisition moderation (`Approve & Publish` -> immediately reflects in Candidate `/job-lists`), funnel conversion KPIs (`aggregatePipelineMetrics`), analytics telemetry (`/api/functions/v1/ga-analytics`), and immutable security audit logs.

Floating `<PortalSwitcherBar />` lets reviewers hop across **Candidate / Employer / Admin** portals seamlessly during live demos.

---

## Architecture Topology

```mermaid
flowchart TB
  subgraph Portals["Nuxt 3 + PrimeVue 4 + Tailwind v4 + Pinia Multi-Portal UI"]
    CAND["Candidate Portal (/ , /job-lists , /applied-job , /login)"]
    CORP["Corporate Employer Portal (/employer)"]
    ADMIN["Admin Operations Console (/admin)"]
    SW["Floating Portal Switcher Bar"]
  end

  subgraph ClientAdapters["Composable Client Layer"]
    SUPA["useSupabase() Local PostgREST + Auth + Storage Adapter"]
    FETCH["useFetchApi() Edge API Adapter"]
  end

  subgraph NitroEdge["Nitro Server & Edge Logic Layer (server/api/** + src/*.ts)"]
    GUARD["portalRouterGuard.ts (HTTP 403 Tenant Isolation)"]
    PIPE["applicationPipeline.ts (FSM + 5-Locale Stage Labels + Audit Log)"]
    MATCH["matchingFilterEngine.ts (JLPT Rank Filter & Funnel Aggregator)"]
    STORE["kbStore.ts (In-Memory PostgREST Joins, RPCs & Synthetic Seed)"]
  end

  CAND --> SUPA
  CAND --> FETCH
  CORP --> GUARD
  ADMIN --> MATCH
  SUPA --> STORE
  FETCH --> STORE
  GUARD --> PIPE
  PIPE --> STORE
  MATCH --> STORE
```

---

## Demo Accounts (Pre-Seeded in Local Login)

Navigate to `/login` (or use one-click demo buttons) with any non-empty password in local demo mode:

| Portal Role | Email | Tenant / Scope | Permissions |
| --- | --- | --- | --- |
| **Candidate** | `candidate@kakehashi-bridge.example` | `cand-10` (Rina Wijaya, JLPT N3) | Profile, CV, Job Apply, Interview Booking |
| **Corporate Employer** | `employer@mirai-precision.example` | `org-mirai` (Mirai Precision Mfg.) | Org-Scoped Applicant Review & Job Submission |
| **Platform Admin** | `admin@kakehashi-bridge.example` | Cross-Tenant Superuser | Moderation Queue, Analytics & Audit Logs |

---

## Key Directories

```text
├── src/
│   ├── types.ts                  # Shared contracts across Candidate, Employer & Admin portals
│   ├── portalRouterGuard.ts      # Tenant isolation & RBAC authorization guard
│   ├── applicationPipeline.ts    # Placement state machine & 5-locale stage labels
│   └── matchingFilterEngine.ts   # JLPT/prefecture filter & KPI funnel aggregator
├── server/
│   ├── utils/
│   │   ├── kbSeed.ts             # Synthetic anonymized multi-portal seed dataset
│   │   └── kbStore.ts            # Stateful PostgREST join parser, RPCs & Edge guard wrapper
│   └── api/
│       ├── portal/               # Employer workspace, transition guard, Admin moderation
│       ├── rest/v1/              # PostgREST & RPC compatibility endpoints
│       ├── auth/v1/              # Local demo token, signup, OTP & OAuth endpoints
│       ├── functions/v1/         # Analytics, Jitsi token, document & interviewer stubs
│       └── storage/v1/           # Synthetic SVG/PDF storage placeholder server
├── composables/                  # useSupabase(), useFetchApi(), useJobApplicationGuard()
├── pages/                        # Nuxt 3 routes including /, /job-lists, /employer, /admin
├── database/schema.sql           # Relational PostgreSQL + RLS schema definition
├── docs/API_CONTRACTS.md         # Multi-portal REST & Edge API contract reference
└── tests/                        # Domain unit tests + Nitro backend integration suite
```

---

## Quick Start & Verification

Requires **Node.js >= 22.6** and **pnpm** (or npm):

```bash
# 1. Install dependencies
pnpm install

# 2. Run domain + dummy backend integration test suites
npm test

# 3. Verify TypeScript & Nuxt production bundle
npm run typecheck
pnpm build

# 4. Start interactive local dev server
pnpm dev
```

Visit:
- Candidate Portal: `http://localhost:3000/` and `http://localhost:3000/job-lists`
- Corporate Employer Portal: `http://localhost:3000/employer`
- Admin Operations Console: `http://localhost:3000/admin`
