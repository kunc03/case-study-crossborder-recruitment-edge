import type { Company, CompanyTranslation, CompanyCard } from '~/types/company';

export class CompanyService {
  private get supabase() {
    return useSupabase();
  }

  // Maps frontend locale codes to companies_translation lang codes (DB uses jp, vn, ch)
  private mapLangForCompany(lang: string) {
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

  private flattenCompany(company: Company, requestedLang: string = 'en'): Company {
    if (!company) return company;
    const translations = company.companies_translation || [];
    if (translations.length === 0) return company;

    const dbLang = this.mapLangForCompany(requestedLang);

    // 1. Try requested language
    let translation: CompanyTranslation | undefined = translations.find(
      (t) => t.lang?.toLowerCase() === dbLang.toLowerCase(),
    );

    // 2. Fallback to English
    if (!translation && dbLang !== 'en') {
      translation = translations.find((t) => t.lang?.toLowerCase() === 'en');
    }

    // 3. Fallback to Indonesian
    if (!translation && dbLang !== 'id') {
      translation = translations.find((t) => t.lang?.toLowerCase() === 'id');
    }

    // 4. Fallback to Japanese
    if (!translation && dbLang !== 'jp') {
      translation = translations.find((t) => t.lang?.toLowerCase() === 'jp' || t.lang?.toLowerCase() === 'ja');
    }

    // 5. Use first available
    if (!translation && translations.length > 0) {
      translation = translations[0];
    }

    if (translation) {
      const cleanTranslatedFields = Object.fromEntries(
        Object.entries(translation).filter(([key, v]) => {
          return !['id', 'company_id', 'lang', 'created_at', 'updated_at'].includes(key) && v !== null && v !== '';
        }),
      );

      return { ...company, ...cleanTranslatedFields };
    }
    return company;
  }

  async getCompanyById(id: string, lang: string = 'en'): Promise<Company | null> {
    try {
      const { data, error } = await this.supabase
        .from('companies')
        .select('*, photos:company_photos(*), facilities:company_facilities(*), companies_translation(*)')
        .eq('id', id)
        .eq('company_status', 'active')
        .is('deleted_at', null)
        .single();

      if (error) throw error;
      return this.flattenCompany(data, lang);
    } catch (error) {
      console.error('[companyService.getCompanyById] Error:', error);
      throw error;
    }
  }

  async getAllCompanies(lang: string = 'en'): Promise<CompanyCard[]> {
    try {
      const { data, error } = await this.supabase
        .from('companies')
        .select(
          'id, company_name, company_description, company_logo, company_status, companies_translation(lang, company_name, company_description), job_postings(id, status)',
        )
        .is('deleted_at', null)
        .eq('company_status', 'active');

      if (error) throw error;

      return (data || []).map((company: Company) => {
        const flattened = this.flattenCompany(company, lang);
        const activeJobPostings = company.job_postings?.filter((jp) => jp.status === 'active') || [];

        return {
          id: flattened.id,
          company_name: flattened.company_name || '',
          company_description: flattened.company_description || '',
          company_logo: flattened.company_logo,
          job_postings_count: activeJobPostings.length,
        };
      });
    } catch (error) {
      console.error('[companyService.getAllCompanies] Error:', error);
      throw error;
    }
  }
}
