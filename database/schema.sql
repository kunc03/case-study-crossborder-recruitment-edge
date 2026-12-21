-- Kakehashi Bridge (Synthetic Case Study Schema)
-- Multi-portal cross-border recruitment database schema (PostgreSQL / Supabase-compatible)
-- Note: All runtime seed data inside this repository is synthetic and in-memory for local demo execution.

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. RBAC & Permissions
CREATE TABLE IF NOT EXISTS roles (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS permissions (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS role_permissions (
  id TEXT PRIMARY KEY,
  role_id TEXT NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
  permission_id TEXT NOT NULL REFERENCES permissions(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS user_role (
  id TEXT PRIMARY KEY,
  user_id UUID NOT NULL,
  role_id TEXT NOT NULL REFERENCES roles(id),
  role_name TEXT NOT NULL
);

-- 2. Candidate Profiles & Documents
CREATE TABLE IF NOT EXISTS profiles (
  id TEXT PRIMARY KEY,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  gender TEXT,
  birth_date DATE,
  phone TEXT,
  address TEXT,
  province TEXT,
  city TEXT,
  jlpt_level TEXT CHECK (jlpt_level IN ('N5','N4','N3','N2','N1')),
  country TEXT,
  picture TEXT,
  cv TEXT,
  registration_method TEXT DEFAULT 'email',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS profile_educations (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  school_name TEXT NOT NULL,
  degree TEXT,
  graduation_year INT
);

CREATE TABLE IF NOT EXISTS profile_work_experiences (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  company_name TEXT NOT NULL,
  position TEXT NOT NULL,
  start_date DATE,
  end_date DATE
);

CREATE TABLE IF NOT EXISTS generated_cv (
  id TEXT PRIMARY KEY,
  profiles_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS user_documents (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  document_name TEXT NOT NULL,
  original_name TEXT,
  file_path TEXT NOT NULL,
  file_size BIGINT DEFAULT 0,
  mime_type TEXT,
  step_context TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Multi-Tenant Employers & Job Requisitions
CREATE TABLE IF NOT EXISTS companies (
  id TEXT PRIMARY KEY,
  company_name TEXT NOT NULL,
  company_logo TEXT,
  industry_sector TEXT,
  city TEXT,
  prefecture TEXT,
  company_status TEXT NOT NULL DEFAULT 'active',
  deleted_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS company_jobs (
  id TEXT PRIMARY KEY,
  company_id TEXT NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  job_name TEXT,
  industry TEXT,
  job_type TEXT,
  prefecture TEXT,
  city TEXT,
  min_jlpt TEXT DEFAULT 'N3',
  salary_min INT,
  salary_max INT,
  recruitment_count INT DEFAULT 1,
  recommended BOOLEAN DEFAULT FALSE,
  status TEXT NOT NULL CHECK (status IN ('pending_review','published','rejected')),
  description TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS job_postings (
  id TEXT PRIMARY KEY,
  company_id TEXT NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  job_title TEXT NOT NULL,
  job_description TEXT,
  industry TEXT,
  job_type TEXT,
  prefecture TEXT,
  city TEXT,
  salary_min INT,
  salary_max INT,
  japanese_level TEXT,
  recommended BOOLEAN DEFAULT FALSE,
  status TEXT NOT NULL DEFAULT 'active',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Application Pipeline State Machine & Edge Audit Log
CREATE TABLE IF NOT EXISTS job_applications (
  id TEXT PRIMARY KEY,
  application_id TEXT NOT NULL UNIQUE,
  job_id TEXT NOT NULL,
  user_id TEXT NOT NULL,
  candidate_id TEXT NOT NULL,
  employer_org_id TEXT NOT NULL REFERENCES companies(id),
  candidate_name TEXT NOT NULL,
  candidate_jlpt TEXT,
  candidate_country TEXT,
  job_title TEXT NOT NULL,
  stage TEXT NOT NULL CHECK (stage IN ('submitted','screening','interview','offer','placed','rejected')),
  status TEXT NOT NULL,
  interview_room TEXT,
  interview_schedule TEXT,
  payment_proof_url TEXT,
  audit_log JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS interview_reservation (
  id TEXT PRIMARY KEY,
  job_application_id TEXT NOT NULL REFERENCES job_applications(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL,
  date DATE NOT NULL,
  start_time_japan TIME NOT NULL,
  room_name TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. Cross-Portal Messaging & Admin Telemetry Logs
CREATE TABLE IF NOT EXISTS conversations (
  id TEXT PRIMARY KEY,
  participant_a TEXT NOT NULL,
  participant_b TEXT NOT NULL,
  last_message TEXT,
  last_message_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS messages (
  id TEXT PRIMARY KEY,
  conversation_id TEXT NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
  sender_id TEXT NOT NULL,
  content TEXT NOT NULL,
  is_read BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS admin_activity_logs (
  id TEXT PRIMARY KEY,
  action TEXT NOT NULL,
  resource TEXT NOT NULL,
  detail TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Tenant Isolation RLS Illustration (mirrors Edge Guard rules enforced in server/utils/kbStore.ts)
ALTER TABLE job_applications ENABLE ROW LEVEL SECURITY;

CREATE POLICY tenant_isolation_employer_apps ON job_applications
  FOR SELECT
  USING (
    employer_org_id = current_setting('app.current_employer_org_id', true)
    OR candidate_id = current_setting('app.current_candidate_id', true)
    OR current_setting('app.current_portal', true) = 'admin'
  );
