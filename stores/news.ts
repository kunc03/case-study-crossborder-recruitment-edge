import { defineStore } from 'pinia';
import { NewsService } from '@/services/news';
import type { NewsItem, NewsDetailResponse, Category } from '~/types/news';

const newsService = new NewsService();

export const useNewsStore = defineStore('news', {
  state: () => ({
    news: [] as NewsItem[],
    newsDetail: null as NewsDetailResponse['data'] | null,
    recentNews: [] as NewsItem[],
    otherNews: [] as NewsItem[],
    newsCategories: [] as Category[],
    total: 0,
    totalPages: 0,
    page: 1,
    limit: 10,
    country: '' as string,
    loading: false,
    error: null as string | null,
  }),

  actions: {
    async fetchNews({
      page = 1,
      category = '',
      limit = 10,
    }: { page?: number; category?: string; limit?: number } = {}) {
      this.loading = true;
      this.error = null;
      try {
        const { data, count, error } = await newsService.getNews({ page, limit, category, country: this.country });
        if (error) throw error;

        this.news = data || [];
        this.total = count ?? (data?.length || 0);
        this.limit = limit;
        this.totalPages = Math.ceil(this.total / this.limit);
        this.page = page;
      } catch (err) {
        this.error = err instanceof Error ? err.message : String(err);
      } finally {
        this.loading = false;
      }
    },

    async fetchNewsBySlug(slug: string) {
      this.error = null;
      this.loading = true;
      try {
        const { data, error } = await newsService.getNewsBySlug(slug);
        if (error) throw error;
        this.newsDetail = data;

        const { data: otherNews, error: otherError } = await newsService.getOtherNews(slug);
        if (otherError) throw otherError;
        this.otherNews = otherNews || [];
      } catch (err) {
        this.error = err instanceof Error ? err.message : String(err);
      } finally {
        this.loading = false;
      }
    },

    async fetchRecentNews() {
      this.error = null;
      this.loading = true;
      try {
        const { data, error } = await newsService.getRecentNews(this.country);
        if (error) throw error;
        this.recentNews = data || [];
      } catch (err) {
        this.error = err instanceof Error ? err.message : String(err);
      } finally {
        this.loading = false;
      }
    },

    setCountry(type: string, country: string, category?: string) {
      this.country = country;
      if (type === 'list-news') {
        this.fetchNews({ category, page: this.page });
      } else if (type === 'recent-news') {
        this.fetchRecentNews();
      }
    },

    async fetchNewsCategories(params: { limit?: number; type?: string; page?: number }) {
      try {
        const { data, error } = await newsService.getCategories(params);
        if (error) throw error;
        this.newsCategories = data || [];
      } catch (err) {
        console.error(err);
      }
    },
  },
});
