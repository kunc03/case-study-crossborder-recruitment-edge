export interface StatisticTranslation {
  id: string;
  lang: string;
  title: string;
  subtitle: string;
}

export interface StatisticItemTranslation {
  id: string;
  lang: string;
  label: string;
}

export interface StatisticItem {
  id: string;
  sort_order: number;
  label: string;
  value: number;
  item_translations?: StatisticItemTranslation[];
}

export interface Statistic {
  id: string;
  code: string;
  title: string;
  subtitle: string;
  chart_type: string;
  is_active: boolean;
  sort_order: number;
  items?: StatisticItem[];
  translations?: StatisticTranslation[];
}
