// Job Application status from database
export type JobApplicationStatus =
  | 'waiting_for_review'
  | 'review_rejected'
  | 'coordinator_interview_schedule'
  | 'coordinator_interview_scheduled'
  | 'coordinator_interview_result'
  | 'coordinator_interview_rejected'
  | 'company_interview'
  | 'company_interview_scheduled'
  | 'company_interview_rejected'
  | 'offer_price'
  | 'upload_document'
  | 'document_review'
  | 'document_rejected'
  | 'goto_japan';

// Job Application path type
export type JobApplicationPath = 'top' | 'bottom' | null;

// Payment Plan interface
export interface PaymentPlan {
  id: string;
  name: string;
  description?: string;
  amount: number;
  currency: string;
  created_at: string;
  updated_at: string;
}

export interface MasterBankAccount {
  id: string;
  bank_name: string;
  account_number: string;
  account_holder: string;
  branch_name?: string | null;
  qr_code_url?: string | null;
  is_active: boolean;
  sort_order: number;
}

// Job Application interface
export interface JobApplication {
  id: string;
  job_id: string;
  user_id: string;
  status: JobApplicationStatus;
  path: JobApplicationPath;
  note?: string;
  payment_plan_id?: string | null;
  payment_plans?: PaymentPlan | null; // Supabase relation
  payment_status?: 'unpaid' | 'pending_verification' | 'verified' | 'rejected' | null;
  payment_proof_url?: string | null;
  payment_proof_uploaded_at?: string | null;
  payment_rejection_note?: string | null;
  created_at: string;
  updated_at: string;
}

// Create job application payload
export interface CreateJobApplicationPayload {
  job_id: string;
  user_id: string;
  status?: JobApplicationStatus;
  path?: JobApplicationPath;
}

// Update job application payload
export interface UpdateJobApplicationPayload {
  status?: JobApplicationStatus;
  path?: JobApplicationPath;
  note?: string | null;
}
