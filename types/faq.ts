export interface FAQ {
  id: string;
  answer: string;
  category: string; // references the parent category id
  question: string;
  created_at: string; // ISO datetime string
  updated_at: string; // ISO datetime string
  sort_order: number;
  orderincategory: number;
  isCollapse?: boolean;
  faq_translation?: Array<{
    question: string;
    answer: string;
  }>;
}

export interface Category {
  id: string;
  name: string;
  sort_order: number;
  created_at: string;
  updated_at: string;
  faq: FAQ[];
  category_translation?: Array<{
    name: string;
  }>;
}
