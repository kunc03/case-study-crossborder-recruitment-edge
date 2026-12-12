# Cross-Border Multi-Portal Recruitment Ecosystem

> **Architecture Case Study & Clean-Room Reference Implementation**  
> **NDA Notice:** This repository contains a clean-room reference implementation and architectural documentation written from scratch to illustrate multi-portal tenant isolation, placement workflow state machines, and edge API contracts. No proprietary source code, employer records, or candidate data are included.

---

## Context & Engineering Problem

Connecting international candidates with corporate employers requires three distinct applications operating over shared domain contracts:
1. **Candidate Portal:** 5-locale discovery, profile portfolios, language proficiency tags (e.g., JLPT), and application tracking.
2. **Corporate Employer Portal:** Job posting lifecycle, applicant pipeline review, interview scheduling, and placement metrics.
3. **Admin Operations Console:** Cross-tenant moderation, employer verification, and analytical dashboards.

All portals consume a unified **Edge API & PostgreSQL RLS layer** where tenant boundaries must remain strictly isolated.

---

## Reference Multi-Portal Topology

```mermaid
flowchart TB
  subgraph Portals["Nuxt 3/4 + PrimeVue Multi-Portal Frontends"]
    CAND["Candidate Portal"]
    CORP["Corporate Employer Portal"]
    ADMIN["Admin Operations Console"]
  end

  subgraph Edge["Edge API Layer (Deno + Hono)"]
    AUTH["Portal JWT & Tenant Guard"]
    PIPE["Placement Pipeline State Machine"]
    QUERY["Multi-Locale Filter & Analytics Aggregator"]
  end

  subgraph DB["PostgreSQL + RLS & Object Storage"]
    PG["Postgres Tables + Row-Level Security"]
    MAPS["Geolocation & Analytics Feeds"]
  end

  CAND --> AUTH
  CORP --> AUTH
  ADMIN --> AUTH
  AUTH --> PIPE
  AUTH --> QUERY
  PIPE --> PG
  QUERY --> PG
  QUERY --> MAPS
```

---

## Placement Pipeline State Diagram

```mermaid
stateDiagram-v2
  [*] --> draft
  draft --> submitted: Candidate Submits Application
  submitted --> screening: Employer Opens Review
  submitted --> withdrawn: Candidate Withdraws
  screening --> interview: Shortlisted for Interview
  screening --> rejected: Screened Out
  screening --> withdrawn: Candidate Withdraws
  interview --> offer: Offer Extended
  interview --> rejected: Declined After Interview
  offer --> placed: Offer Accepted & Visa Verified
  offer --> withdrawn: Candidate Declined Offer
```

---

## Repository Structure

```text
├── README.md
├── package.json
├── tsconfig.json
└── src/
    ├── types.ts                  # Shared contracts across Candidate, Employer & Admin portals
    ├── portalRouterGuard.ts      # Cross-portal tenant isolation & role access checks
    ├── applicationPipeline.ts    # Placement state machine, audit trail & 5-locale labels
    └── matchingFilterEngine.ts   # Job/candidate search filter & chart analytics aggregator
└── tests/
    └── recruitment.test.ts       # Unit tests for tenant isolation, pipeline & analytics
```

---

## Running Verification Locally

Requires **Node.js >= 22.6**:

```bash
npm test
npm run typecheck
```
