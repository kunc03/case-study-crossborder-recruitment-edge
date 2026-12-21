export class CompanyLogoService {
  private get supabase() {
    return useSupabase();
  }

  getCompanyLogo(params: { type?: string } = {}) {
    const query = this.supabase.from('company_logos').select('type, image');

    if (params.type) {
      query.eq('type', params.type);
    }

    return query.order('sort_order', { ascending: true });
  }
}
