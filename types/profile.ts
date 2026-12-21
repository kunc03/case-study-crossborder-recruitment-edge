export interface ProfileForm {
  id?: string;
  picture: string | File | null;
  full_name: string;
  gender: string;
  birth_date: string | Date | null;
  birth_place: string;
  age: number;
  phone: string;
  email: string | null;
  marital_status: string;
  nationality: string;
  line_id: string;
  instagram: string;
  x: string;
  facebook: string;
  linkedin: string;
  address: string;
  province: string;
  city: string;
  postal_code: string;
  self_description: string;
  cv: string | File | null;
  generated_cv: string | File | null;
  visa_file?: string | File | null;
  visa_expiry_date?: string | Date | null;
  visa_status?: 'Valid' | 'Expiring Soon' | 'Expired' | null;
}
export interface ProvincesType {
  id: string;
  name: string;
  label: string;
  value: string;
  code: string;
  province_code: string;
}

export interface OrganizationExperience {
  id?: string;
  name: string;
  position: string;
  start_date: string | Date | null;
  end_date: string | Date | null;
  description: string;
}

export interface Achievement {
  id?: string;
  name: string;
  year: number | null;
  description?: string;
}

export interface Education {
  id?: string;
  type: string;
  school_name: string;
  graduation_year: number | null;
  field_of_study: string;
  score: number | null;
  organization?: string;
  organization_experiences?: OrganizationExperience[];
  achievements?: Achievement[];
  degree: string;
}

export interface EducationType {
  label: string;
  value: string;
}

export interface WorkExperience {
  id?: string;
  company_name: string;
  position: string;
  start_date: string;
  end_date: string | null;
  description: string;
  skill: string;
}

export interface GetAllWorkExperience {
  page?: number;
  pageSize?: number;
}
