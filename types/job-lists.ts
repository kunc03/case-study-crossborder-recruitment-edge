// Types for the public "Job Lists" feature, backed by the `company_jobs` table
// (jobs posted by companies through the kb-employer portal).
// Ported from kb-employer: types/job-lists.ts + types/company-job.ts (detail).

export type JobListStatus = 'draft' | 'pending' | 'rejected' | 'published' | 'unpublished';

export interface CompanyJob {
  id: string;
  company_id: string;
  recommended?: boolean;

  // General info
  industry?: string;
  job_name?: string;
  image_banner?: string;
  title: string;

  // Narrative sections (WYSIWYG HTML) + admin-managed labels
  label_field_what_we_do?: string;
  what_we_do?: string;
  label_field_why_we_do?: string;
  why_we_do?: string;
  label_field_how_we_do?: string;
  how_we_do?: string;
  label_field_a_new_team_member?: string;
  a_new_team_member?: string;

  // Recruitment info
  job_type?: string;
  recruitment_count?: number;

  // Location
  prefecture?: string;
  city?: string;

  // Salary (monthly, JPY)
  salary_start?: number;
  salary_end?: number;

  // Working conditions
  working_hour_start?: string;
  working_hour_end?: string;
  working_hours?: string[];
  holiday_count?: number;

  // Requirements
  required_qualifications?: string;
  expected_japanese_level?: string;
  expected_candidate?: string;

  status?: JobListStatus;
  deleted_at?: string | null;
  published_at?: string | null;

  created_at?: string;
  updated_at?: string;

  // Not real `company_jobs` columns — hydrated from the joined `companies` row.
  company_name?: string;
  company_logo?: string;
}

export interface JobListFilters {
  industry?: string;
  // Exact match on `job_name` (Job Title dropdown).
  jobTitle?: string;
  jobType?: string;
  prefecture?: string | string[];
  city?: string;
  // Partial, case-insensitive match on `title` and `job_name`.
  keyword?: string;
  // true = recommended only, false = non-recommended only, omitted = both.
  recommended?: boolean;
  page?: number;
  limit?: number;
  sortBy?: 'newest' | 'popular' | 'recommended';
}

export type JobListQuery = Omit<JobListFilters, 'recommended'>;

export interface JobListResult {
  data: CompanyJob[];
  total: number;
  page: number;
  limit: number;
}

// Detail shape — identical to kb-employer types/company-job.ts (CompanyJobDetail).
export interface CompanyJobCompany {
  name: string;
  logo: string | null;
  industry: string | null;
  location: string | null;
  website_url: string | null;
  established_date: string | null;
  employee_count: number | string | null;
  tagline: string | null;
  address_detail: string | null;
  map_url: string | null;
}

export interface CompanyJobDetail {
  id: string;
  company_id: string;
  status: 'pending' | 'rejected' | 'published' | 'unpublished';
  deleted_at: string | null;
  recommended: boolean;

  image_banner: string | null;
  title: string;
  job_type: string | null;
  prefecture: string | null;
  city: string | null;

  salary_start: number | null;
  salary_end: number | null;
  working_hour_start: string | null;
  working_hour_end: string | null;
  working_hours?: string[] | null;
  holiday_count: number | null;

  required_qualifications: string | null;
  expected_japanese_level: string | null;
  expected_candidate: string | null;

  what_we_do: string | null;
  label_field_what_we_do: string;
  why_we_do: string | null;
  label_field_why_we_do: string;
  how_we_do: string | null;
  label_field_how_we_do: string;
  a_new_team_member: string | null;
  label_field_a_new_team_member: string;

  company: CompanyJobCompany;
}
