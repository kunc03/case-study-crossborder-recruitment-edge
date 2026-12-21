import { useSupabase } from '~/composables/useSupabase';

export type PageBannerKey = 'why-kakehashi' | 'news' | 'company' | 'faq';

export interface PageBanner {
  id: string;
  page_key: PageBannerKey;
  image: string | null;
  overlay_opacity: number;
  is_active: boolean;
}

export class PageBannerService {
  private get supabase() {
    return useSupabase();
  }

  // Banner aktif untuk satu halaman (diatur dari admin panel)
  async getActiveByKey(pageKey: PageBannerKey) {
    return await this.supabase
      .from('page_banner')
      .select('id, page_key, image, overlay_opacity, is_active')
      .eq('page_key', pageKey)
      .eq('is_active', true)
      .maybeSingle();
  }
}
