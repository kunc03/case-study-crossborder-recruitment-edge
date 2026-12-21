export interface GeneratedCv {
  id?: string;
  profiles_id: string;
  name: string;
  name_furigana: string;
  gender: 'male' | 'female' | 'others';
  citizenship: string;
  address: string;
  nick_name: string;
  age: number | null;
  height: number | null;
  weight: number | null;
  religion: string;
  birth_date: string | Date | null;
  birth_place: string;
  blood_type: 'A' | 'B' | 'AB' | 'O' | '';
  married_status: string;
  japanese_certification: string;
  japanese_score: string;
  ssw_certificate: string;
  ssw_level: string;
  sim: string;
  coe_application_history: string;
  japan_entry_exit_count: number;
  latest_japan_entry_date: string | Date | null;
  latest_japan_exit_date: string | Date | null;
  self_appeal: string;
  photo: string | File | null;
  created_at?: string;
  updated_at?: string;

  // Virtual fields for the form
  work_experiences: CvWorkExperience[];
  family_members: CvFamilyMember[];
  education_histories: CvEducationHistory[];
}

export interface CvWorkExperience {
  id?: string;
  generated_cv_id?: string;
  start_periode: string | Date | null;
  end_periode: string | Date | null;
  description: string;
  company_name: string;
  created_at?: string;
  updated_at?: string;
}

export interface CvFamilyMember {
  id?: string;
  generated_cv_id?: string;
  name: string;
  relationship: string;
  age: number | null;
  job: string;
  created_at?: string;
  updated_at?: string;
}

export interface CvEducationHistory {
  id?: string;
  generated_cv_id?: string;
  start_periode: string | Date | null;
  end_periode: string | Date | null;
  school_name: string;
  school_type: string;
  major: string;
  ownership: string;
  education_level: string;
  created_at?: string;
  updated_at?: string;
}
