export class NewsService {
  private get supabase() {
    return useSupabase();
  }

  async getNews(params: { page?: number; limit?: number; category?: string; country?: string }) {
    const { page = 1, limit = 10, category = '', country } = params;

    const from = (page - 1) * limit;
    const to = from + limit - 1;

    const selectRelation = category
      ? '*, news_category_relations!inner(news_categories!inner(id,name))'
      : '*, news_category_relations(news_categories(id,name))';

    let query = this.supabase
      .from('news')
      .select(selectRelation, { count: 'exact' })
      .eq('status', 'published')
      .order('created_at', { ascending: false })
      .range(from, to);

    if (category) {
      query = query.eq('news_category_relations.news_categories.name', category);
    }

    if (country) {
      query = query.eq('country', country);
    }

    return query;
  }

  async getNewsBySlug(slug: string) {
    return this.supabase
      .from('news')
      .select('*, news_category_relations(news_categories(id,name))')
      .eq('status', 'published')
      .eq('slug', slug)
      .single();
  }

  async getOtherNews(slug: string) {
    return this.supabase
      .from('news')
      .select('*, news_category_relations(news_categories(id,name))')
      .eq('status', 'published')
      .neq('slug', slug)
      .order('created_at', { ascending: false })
      .limit(5);
  }

  async getRecentNews(country?: string) {
    let query = this.supabase
      .from('news')
      .select('*, news_category_relations(news_categories(id,name))')
      .eq('status', 'published')
      .order('created_at', { ascending: false })
      .limit(5);

    if (country) {
      query = query.eq('country', country);
    }

    return query;
  }

  async getCategories(params: { limit?: number; type?: string; page?: number }) {
    let query = this.supabase.from('news_categories').select('*');

    if (params.type) {
      query = query.eq('type', params.type);
    }

    if (params.limit) {
      query = query.limit(params.limit);
    }

    if (params.page && params.limit) {
      const from = (params.page - 1) * params.limit;
      const to = from + params.limit - 1;
      query = query.range(from, to);
    }

    return query;
  }
}
