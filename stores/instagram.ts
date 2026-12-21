import { defineStore } from 'pinia';
import { InstagramService } from '@/services/instagram';
import type { InstagramItem, InstagramResponse } from '~/types/instagram';
import type { SuccessResponseRest } from '~/types/response';

const instagramService = new InstagramService();

export const useInstagramStore = defineStore('instagram', {
  // <-- id changed
  state: () => ({
    instagram: [] as InstagramItem[],
    total: 0,
    page: 1,
    pageSize: 0,
    country: '' as string,
    loading: false,
    error: null as string | null,
  }),

  actions: {
    async fetchInstagram() {
      this.loading = true;
      this.error = null;
      try {
        const res = (await instagramService.getInstagram()) as SuccessResponseRest<InstagramItem[]>;
        console.log('fetchInstagram response:', res);
        if (res?.status === 200) {
          // this.instagram = res.data?.data || [];
          this.instagram = Array.isArray(res.data) ? res.data : [];
        } else {
          this.error = res?.statusText || 'Failed to fetch instagram list';
        }
      } catch (err) {
        this.error = err instanceof Error ? err.message : String(err);
      } finally {
        this.loading = false;
      }
    },
  },
});
