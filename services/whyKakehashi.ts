import { useSupabase } from '~/composables/useSupabase';

export class WhyKakehashiService {
  private get supabase() {
    return useSupabase();
  }

  // Mengambil hanya item yang is_active = true
  async getActiveList() {
    return await this.supabase
      .from('why_kakehashi')
      .select('*')
      .eq('is_active', true)
      .order('created_at', { ascending: true });
  }

  // Mengambil detail berdasarkan ID
  async getById(id: string) {
    return await this.supabase.from('why_kakehashi').select('*').eq('id', id).single();
  }
}
