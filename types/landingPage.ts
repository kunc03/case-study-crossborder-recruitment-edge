export interface LandingPageSettings {
  id: string;
  header_logo: string;
  banner_title: string;
  banner_subtitle: string;
  banner_image: string;
  tagline_title: string;
  tagline_image: string;
  footer_logo: string;
  quotes: string;
  facebook: string;
  x: string;
  youtube: string;
  linkedin: string;
  instagram: string;
  email: string;
  phone: string;
  line: string;
  address: string;
  apply_title: string;
  apply_subtitle: string;
  bannerimage_sm: string;
  taglineimage_sm: string;
  line_qr: string;
  about_title: string;
  about_subtitle: string;
  why_kakehashi_title: string;
  why_kakehashi_subtitle: string;
  top_picks_title: string;
  top_picks_subtitle: string;
  statistics_title: string;
  statistics_subtitle: string;
  partner_title: string;
  partner_subtitle: string;
  news_title: string;
  news_subtitle: string;
  faq_title: string;
  faq_subtitle: string;
  social_media_title: string;
  social_media_subtitle: string;
  cta_title: string;
  cta_subtitle: string;
  footer_title: string;
  footer_subtitle: string;
}

export interface ProgramStat {
  id: string;
  icon: string;
  name: string;
  order: number;
  lang: string;
  amount: string;
  program_stats_translation?: ProgramStatTranslation[];
}

export interface Guide {
  id: string;
  title: string | null;
  content: string | null;
  image: string | null;
  slug: string | null;
  guides_translation?: GuideTranslation[];
}

export interface StepGuide {
  order?: number | null;
  guides: Guide;
}

export interface SimpleStep {
  id: string;
  order: number;
  title: string;
  content: string;
  image: string;
  lang: string;
  step_guides?: StepGuide[];
  steps_translation?: SimpleStepTranslation[];
}

export interface WhyJapanItem {
  id?: string;
  title: string;
  content: string;
  whyjapan_images: WhyJapanImage[];
  whyjapan_translation?: WhyJapanTranslation[];
}

export interface WhyJapanImage {
  id?: string;
  image: string;
}

export interface LandingWhyKakehashiItem {
  id: string;
  icon: string | null;
  title: string;
  description: string | null;
  link_url?: string | null;
  sort_order: number;
  is_active: boolean;
  landing_why_kakehashi_translation?: LandingWhyKakehashiTranslation[];
}

export interface LandingWhyKakehashiTranslation {
  id?: string;
  landing_why_kakehashi_id: string;
  lang: string;
  title: string;
  description: string;
}

export type SocialMediaResponse = {
  facebook?: string | null;
  instagram?: string | null;
  twitter?: string | null;
  youtube?: string | null;
  linkedin?: string | null;
};

export type SocialMediaUI = {
  key: string;
  name: string;
  icon: string;
  url: string;
};

export interface LandingPageTranslation {
  banner_title?: string | null;
  banner_subtitle?: string | null;
  tagline_title?: string | null;
  quotes?: string | null;
  address?: string | null;
  apply_title?: string | null;
  apply_subtitle?: string | null;
  about_title?: string | null;
  about_subtitle?: string | null;
  why_kakehashi_title?: string | null;
  why_kakehashi_subtitle?: string | null;
  top_picks_title?: string | null;
  top_picks_subtitle?: string | null;
  statistics_title?: string | null;
  statistics_subtitle?: string | null;
  partner_title?: string | null;
  partner_subtitle?: string | null;
  news_title?: string | null;
  news_subtitle?: string | null;
  faq_title?: string | null;
  faq_subtitle?: string | null;
  social_media_title?: string | null;
  social_media_subtitle?: string | null;
  cta_title?: string | null;
  cta_subtitle?: string | null;
  footer_title?: string | null;
  footer_subtitle?: string | null;
}

export interface ProgramStatTranslation {
  name?: string | null;
  amount?: string | null;
}

export interface SimpleStepTranslation {
  title?: string | null;
  content?: string | null;
}

export interface WhyJapanTranslation {
  title?: string | null;
  content?: string | null;
}

export interface GuideTranslation {
  title?: string | null;
  content?: string | null;
}
