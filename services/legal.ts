export class LegalService {
  private get supabase() {
    return useSupabase();
  }

  async getTermsAndConditions() {
    return this.supabase.from('terms_and_conditions').select('content').eq('type', 'user').single();
  }

  async getPrivacyPolicy() {
    return this.supabase.from('privacy_policy').select('content').eq('type', 'user').single();
  }
}
