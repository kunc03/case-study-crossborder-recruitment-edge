import { GuidesService } from '~/services/guides';
import type { GuidesItem } from '~/types/guides';

const guidesService = new GuidesService();

export const useGuideStore = defineStore('guides', {
  state: () => ({
    guides: [] as GuidesItem[],
    guidesDetail: null as GuidesItem | null,
    otherGuides: [] as GuidesItem[],
    loading: false,
    error: null as string | null,
  }),
  actions: {
    async fetchGuides(lang?: string) {
      this.error = null;
      this.loading = true;
      try {
        const { data, error } = await guidesService.getGuides(lang);
        if (error) throw error;

        this.guides = data || [];
      } catch (err) {
        this.error = err instanceof Error ? err.message : String(err);
      } finally {
        this.loading = false;
      }
    },

    async fetchGuidesBySlug(slug: string, lang?: string) {
      this.error = null;
      this.loading = true;
      try {
        const { data, error } = await guidesService.getGuidesBySlug(slug, lang);
        if (error) throw error;
        this.guidesDetail = data;

        const { data: otherGuides, error: otherError } = await guidesService.getOtherGuides(slug, lang);
        if (otherError) throw otherError;
        this.otherGuides = otherGuides || [];
      } catch (err) {
        this.error = err instanceof Error ? err.message : String(err);
      } finally {
        this.loading = false;
      }
    },
  },
});
