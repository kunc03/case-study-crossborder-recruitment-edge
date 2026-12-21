# API Contracts — Kakehashi Bridge Multi-Portal Recruitment Platform

This application replaces external Supabase cloud dependencies with a deterministic local **Nitro Dummy Backend** (`server/api/**`) backed by an in-memory store (`server/utils/kbStore.ts`) and seeded synthetic dataset (`server/utils/kbSeed.ts`).

---

## 1. Multi-Portal Edge Endpoints (`/api/portal/*`)

### `GET /api/portal/employer/workspace?employer_org_id=<orgId>`
Returns strictly tenant-scoped applications and job requisitions for a single Japanese employer (`org-mirai`, `org-aoi`, or `org-setouchi`).
- **Response (`200`)**: `{ employer, applications: JobApplicationRow[], jobs: CompanyJobRow[] }`
- **Errors**: `404 ERR_ORG_NOT_FOUND`

### `POST /api/portal/employer/jobs`
Submits a new job requisition from the Corporate Employer Portal. All new requisitions enter `pending_review` moderation status.
- **Request Body**: `{ employer_org_id: string, title: string, prefecture?: string, min_jlpt?: string }`
- **Response (`200`)**: `{ success: true, job }` (logged to `admin_activity_logs`)

### `POST /api/portal/applications/:id/transition`
Advances or withdraws a candidate application through the pipeline state machine.
- **Security**: Invokes `authorizeApplicationAccess` (`src/portalRouterGuard.ts`). Cross-organization employer mutations return **HTTP 403** and record a `tenant_violation_blocked` audit event.
- **State Machine**: Invokes `transitionApplicationStage` (`src/applicationPipeline.ts`). Illegal stage transitions (such as `rejected -> offer`) return **HTTP 409**.
- **Request Body**: `{ next_stage, actor_portal, actor_org_id?, actor_candidate_id?, note? }`
- **Response (`200`)**: `{ success: true, application }`

### `GET /api/portal/admin/overview`
Aggregates platform-wide metrics (`aggregatePipelineMetrics`), all partner employers, the moderation queue, and recent audit trail entries.

### `POST /api/portal/admin/jobs/:id/moderate`
Approves (`published`) or rejects (`rejected`) a pending employer job requisition. Approving a job syncs it into active candidate `job_postings` immediately.
- **Request Body**: `{ status: 'published' | 'rejected' }`

---

## 2. PostgREST Compatibility Adapter (`/api/rest/v1/*`)

The frontend `useSupabase()` composable translates fluent Supabase query chains (`.from(table).select(...).eq(...).ilike(...).in(...).order(...).range(...)`) into JSON descriptors posted to:

- `POST /api/rest/v1/:table` (supports `SELECT`, nested relation joins including `!inner` and FK hints, `INSERT`, `UPDATE`, `UPSERT`, `DELETE`)
- `POST /api/rest/v1/rpc/:fn` (`get_available_interview_slots`, `assign_interview_reservation`, `get_my_deletion_status`, `request_account_deletion`, `cancel_account_deletion`, `unsubscribe_user_via_token`)

---

## 3. Local Auth, Storage & Edge Functions

- `POST /api/auth/v1/token` | `signup` | `otp` | `verify-otp` | `oauth` | `GET /api/auth/v1/user`
- `POST /api/storage/v1/object/:bucket/*` | `GET /api/storage/v1/object/public/:bucket/*` (serves synthetic SVG/PDF placeholders)
- `GET /api/functions/v1/ga-analytics` (synthetic 30-day funnel metrics for Admin Ops Console)
- `GET /api/functions/v1/stats/program` | `api/v1/documents` | `interviewer` | `jitsi-token` | `email-sender`
- `GET /api/health` & `GET /api/geo` (offline IP/country fallback returning `JP`)
