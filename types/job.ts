import type { Company, CompanyBranch } from './company';

export interface Job {
  id?: number;
  job_title: string;
  job_type: string;
  job_opening: string;
  visa_type: string;
  japanese_level_min: string;
  japanese_level_max: string;
  probation_period: string;
  contract: string;
  job_description_tag: string[];
  job_description: string;
  recruitment_reason: string;
  age_start: number;
  age_end: number;
  application_requirement: string;
  required_skill: string;
  preferred_skills: string;
  qualification: string;
  address: string;
  prefecture: string;
  city: string;
  place_of_work: string;
  work_env_tag: string[];
  work_env: string;
  transfer: string;
  salary_start: number;
  salary_end: number;
  bonus: string;
  salary_description: string;
  working_hours: string[];
  working_hours_desc: string;
  benefits_tag: string[];
  holiday_leave_tag: string[];
  holiday_leave: string;
  remarks: string;
  active: boolean;
  recommended: boolean;
  notes: string;
  benefits_description: string;
  companies?: Company;
  company_branches?: CompanyBranch;
  job_photos?: Array<{ id?: number; image: string; sort?: number }>;
  created_at?: string;
  updated_at?: string;
  job_posting_translations?: JobPostingTranslation[];
}

export interface JobPostingTranslation {
  id: number;
  job_posting_id?: number;
  lang: string;
  job_title?: string;
  job_description?: string;
  application_requirement?: string;
  required_skill?: string;
  preferred_skills?: string;
  qualification?: string;
  place_of_work?: string;
  work_env?: string;
  salary_description?: string;
  working_hours_desc?: string;
  holiday_leave?: string;
  remarks?: string;
  notes?: string;
  benefits_description?: string;
  created_at?: string;
  updated_at?: string;
}

export interface JobBanner {
  id?: string;
  image: string;
  sort?: number;
}
