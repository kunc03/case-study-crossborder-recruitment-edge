export interface NewsCategory {
  news_categories: {
    id: string;
    name: string;
  };
}

export interface NewsItem {
  id: string;
  slug: string;
  country: string;
  publishedby: string;
  publishedat: string;
  title: string;
  image: string;
  content: string;
  news_category_relations: NewsCategory[];
}

export interface NewsResponse {
  response: boolean;
  data: [];
  page: number;
  limit: number;
  totalRecords: number;
  message: string;
}

export interface Category {
  news_categories: {
    id: string;
    name: string;
  };
}

export interface NewsDetailResponse {
  response: boolean;
  data: {
    id: string;
    slug: string;
    country: string;
    publishedby: string;
    publishedat: string;
    title: string;
    image: string;
    content: string;
    news_category_relations: Category[];
    other_news: NewsItem[];
  };
  message: string;
}
