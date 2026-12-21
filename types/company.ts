export interface Company {
  id?: string;
  company_name: string;
  company_name_furigana: string;
  industry_sector: string | null;
  company_number: number | null;
  established_year: Date | null;
  company_description: string | null;
  company_address: string;
  company_logo: string | null;
  postal_code: string;
  city: string;
  prefecture: string;
  maps: string | null;
  facebook: string | null;
  twitter: string | null;
  linkedin: string | null;
  instagram: string | null;
  company_website: string | null;
  company_features: string | null;
  fax_number: string | null;
  email: string;
  phone: string | number;
  no_employee_start: number | null;
  no_employee_end: number | null;
  average_age: number | null;
  video: string | null;
  pic_first_name: string;
  pic_last_name: string;
  user_id: string;
  capital: string | null;
  publicly_traded: string | null;
  future_prospect: string | null;
  future_development: string | null;
  director_first_name_furigana: string | null;
  director_last_name_furigana: string | null;
  pic_first_name_furigana: string | null;
  pic_last_name_furigana: string | null;
  pic_position: string | null;
  director_first_name: string | null;
  director_last_name: string | null;
  affiliate_company: string | null;
  bank_account: string | null;
  remarks: string | null;
  photos?: CompanyPhotos[];
  facilities?: CompanyFacilities[];
  companies_translation?: CompanyTranslation[];
  job_postings?: Array<{ id: string; status: string }>;
}

export interface CompanyTranslation {
  id: string;
  company_id: string;
  lang: string;
  company_name?: string | null;
  company_description?: string | null;
  company_features?: string | null;
  future_development?: string | null;
  future_prospect?: string | null;
  director_last_name_furigana?: string | null;
  director_first_name_furigana?: string | null;
  director_last_name?: string | null;
  director_first_name?: string | null;
  pic_position?: string | null;
  pic_last_name_furigana?: string | null;
  pic_first_name_furigana?: string | null;
  company_address?: string | null;
  city?: string | null;
  prefecture?: string | null;
  remarks?: string | null;
  industry_sector?: string | null;
  pic_last_name?: string | null;
  pic_first_name?: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface CompanyFacilities {
  id?: string;
  company_id: string;
  facility: string;
}

export interface CompanyPhotos {
  id?: string | null;
  company_id: string;
  image: string;
}

export interface CompanyBranch {
  id?: string;
  company_id: string;
  name: string;
  address: string;
  city: string;
  prefecture: string;
  postal_code: string;
  maps: string | null;
}

export interface CompanyCard {
  id?: string;
  company_logo: string | null;
  company_name: string;
  company_description: string;
  job_postings_count?: number;
}
