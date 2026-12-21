export interface CompanyViolation {
  id: string;
  company_id: string;
  employee_id: string;
  violation_level: 'green' | 'yellow' | 'red';
  title: string;
  reason: string;
  attachment_url: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
  employee?: {
    id: string;
    employee_name: string;
    employee_email: string | null;
    photo_url: string | null;
    profile_id?: string;
  };
  creator?: {
    id: string;
    full_name: string | null;
  };
}
