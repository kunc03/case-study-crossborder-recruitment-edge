// services/instagram.ts
import type { InstagramResponse } from '~/types/instagram';

export class InstagramService {
  private get supabase() {
    return useSupabase();
  }

  getInstagram() {
    return this.supabase.from('instagram').select('*').order('created_at', { ascending: false }).limit(3);
  }
}
