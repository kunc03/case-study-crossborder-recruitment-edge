export class LandingPageService {
  private get supabase() {
    return useSupabase();
  }

  getLandingPage() {
    return this.supabase.from('landing_page_settings').select('*').single();
  }

  getLandingPageTranslation(lang: string) {
    return this.supabase.from('landing_page_settings_translation').select('*').eq('lang', lang).maybeSingle();
  }

  getProgramStats(dbLang?: string | null) {
    const select = dbLang ? '*, program_stats_translation!left(name, amount)' : '*';
    let query = this.supabase.from('program_stats').select(select);

    if (dbLang) {
      query = query.eq('program_stats_translation.lang', dbLang);
    }

    return query.limit(4).order('order', { ascending: true });
  }

  getSimpleSteps(dbLang?: string | null) {
    const steps_select = dbLang ? '*, steps_translation!left(title, content)' : '*';
    const guides_select = dbLang ? '*, guides_translation!left(title, content)' : '*';

    let query = this.supabase.from('steps').select(`
      ${steps_select},
      step_guides(
        order,
        guides(
          ${guides_select}
        )
      )
    `);

    if (dbLang) {
      query = query.eq('steps_translation.lang', dbLang).eq('step_guides.guides.guides_translation.lang', dbLang);
    }

    return query.order('id', { ascending: true });
  }

  getWhyJapan(dbLang?: string | null) {
    const select = dbLang
      ? '*, whyjapan_images(*), whyjapan_translation!left(title, content)'
      : '*, whyjapan_images(*)';

    let query = this.supabase.from('whyjapan').select(select);

    if (dbLang) {
      query = query.eq('whyjapan_translation.lang', dbLang);
    }

    return query.order('sort_order', { ascending: true });
  }

  getSocialMedia() {
    return this.supabase
      .from('landing_page_settings')
      .select('facebook, x, youtube, linkedin, instagram')
      .maybeSingle();
  }

  getLandingWhyKakehashi(dbLang?: string | null) {
    const select = dbLang ? '*, landing_why_kakehashi_translation!left(title, description, lang)' : '*';

    let query = this.supabase.from('landing_why_kakehashi').select(select).eq('is_active', true);

    if (dbLang) {
      query = query.eq('landing_why_kakehashi_translation.lang', dbLang);
    }

    return query.order('sort_order', { ascending: true }).limit(6);
  }

  getGuides(dbLang?: string | null) {
    const select = dbLang ? '*, guides_translation!left(title, content)' : '*';
    let query = this.supabase.from('guides').select(select);

    if (dbLang) {
      query = query.eq('guides_translation.lang', dbLang);
    }

    return query.order('created_at', { ascending: false }).limit(5);
  }
}
