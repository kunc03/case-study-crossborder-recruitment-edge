import type { GuidesItem } from '~/types/guides';

interface RawGuide extends GuidesItem {
  guides_translation?: {
    title: string;
    content: string;
    lang: string;
  }[];
}

interface SupabaseResponse<T> {
  data: T | null;
  error: unknown;
  count: number | null;
  status: number;
  statusText: string;
}

export class GuidesService {
  private get supabase() {
    return useSupabase();
  }

  private mapLang(lang: string) {
    const map: Record<string, string> = {
      en: 'en',
      id: 'id',
      vi: 'vn',
      vn: 'vn',
      zh: 'ch',
      ch: 'ch',
      ja: 'jp',
      jp: 'jp',
      'zh-CN': 'ch',
      'zh-TW': 'ch',
    };
    return map[lang] || lang;
  }

  private flattenGuides(data: RawGuide, lang: string | null): GuidesItem {
    if (!data) return data;

    if (lang === 'en') {
      return {
        ...data,
        title: data.title,
        content: data.content,
      };
    }

    const translations = data.guides_translation || [];
    const translation = lang ? translations.find((t) => t.lang === lang) : translations[0];

    if (translation) {
      return {
        ...data,
        title: translation.title || data.title,
        content: translation.content || data.content,
      };
    }
    return data;
  }

  async getGuides(lang?: string) {
    const dbLang = lang ? this.mapLang(lang) : null;
    const query = this.supabase.from('guides').select('*, guides_translation(title, content, lang)');

    const res = (await query) as unknown as SupabaseResponse<RawGuide[]>;
    if (res.data) {
      const flattenedData = res.data.map((item) => this.flattenGuides(item, dbLang));
      return { ...res, data: flattenedData } as unknown as SupabaseResponse<GuidesItem[]>;
    }
    return res as unknown as SupabaseResponse<GuidesItem[]>;
  }

  async getGuidesBySlug(slug: string, lang?: string) {
    const dbLang = lang ? this.mapLang(lang) : null;
    const query = this.supabase.from('guides').select('*, guides_translation(title, content, lang)').eq('slug', slug);

    const res = (await query.single()) as unknown as SupabaseResponse<RawGuide>;
    if (res.data) {
      const flattenedData = this.flattenGuides(res.data, dbLang);
      return { ...res, data: flattenedData } as unknown as SupabaseResponse<GuidesItem>;
    }
    return res as unknown as SupabaseResponse<GuidesItem>;
  }

  async getOtherGuides(slug: string, lang?: string) {
    const dbLang = lang ? this.mapLang(lang) : null;
    const query = this.supabase
      .from('guides')
      .select('*, guides_translation(title, content, lang)')
      .neq('slug', slug)
      .order('created_at', { ascending: false })
      .limit(5);

    const res = (await query) as unknown as SupabaseResponse<RawGuide[]>;
    if (res.data) {
      const flattenedData = res.data.map((item) => this.flattenGuides(item, dbLang));
      return { ...res, data: flattenedData } as unknown as SupabaseResponse<GuidesItem[]>;
    }
    return res as unknown as SupabaseResponse<GuidesItem[]>;
  }
}
