export class FaqService {
  private get supabase() {
    return useSupabase();
  }

  getAllCategory(dbLang?: string | null) {
    const select = dbLang ? '*, faq!inner (*, faq_translation!left(question, answer))' : '*, faq!inner (*)';

    let query = this.supabase.from('faq_categories').select(select);

    if (dbLang) {
      query = query.eq('faq.faq_translation.lang', dbLang);
    }

    return query.is('faq.deleted_at', null).order('sort_order', { ascending: true });
  }

  getAllFaq(dbLang?: string | null) {
    const select = dbLang ? 'question, answer, faq_translation!left(question, answer)' : 'question, answer';

    let query = this.supabase.from('faq').select(select);

    if (dbLang) {
      query = query.eq('faq_translation.lang', dbLang);
    }

    return query
      .is('deleted_at', null)
      .not('sort_order', 'is', null)
      .order('sort_order', { ascending: true })
      .limit(10);
  }
}
