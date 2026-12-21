import type { Job } from '~/types/job';
import type { Company, CompanyTranslation } from '~/types/company';
import { useSupabase } from '~/composables/useSupabase';

export class JobService {
  private get supabase() {
    return useSupabase();
  }

  // Maps frontend locale codes to job_posting_translations lang codes
  // DB constraint uses: 'en', 'id', 'vn', 'ch', 'jp'
  private mapLang(lang: string) {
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
      // Filter out null/empty fields to preserve master data
      const cleanTranslatedFields = Object.fromEntries(
        Object.entries(translation).filter(([key, v]) => {
          return !['id', 'company_id', 'lang', 'created_at', 'updated_at'].includes(key) && v !== null && v !== '';
        }),
      );

      return { ...company, ...cleanTranslatedFields } as Company;
    }
    return company;
  }

  private flattenJob(job: Job, requestedLang: string = 'en'): Job {
    if (!job) return null as unknown as Job;

    // Flatten company translations first
    if (job.companies) {
      job = { ...job, companies: this.flattenCompany(job.companies, requestedLang) };
    }

    const translations = job.job_posting_translations || [];
    const dbLang = this.mapLang(requestedLang);

    // 1. Try requested language (case-insensitive)
    let translation = translations.find((t) => t.lang?.toLowerCase() === dbLang.toLowerCase());

    // 2. Try English if not requested language (fallback)
    if (!translation && dbLang !== 'en') {
      translation = translations.find((t) => t.lang?.toLowerCase() === 'en');
    }

    // 3. Try Indonesian if still nothing (fallback)
    if (!translation && dbLang !== 'id') {
      translation = translations.find((t) => t.lang?.toLowerCase() === 'id');
    }

    // 4. Try Japanese if still nothing (fallback)
    if (!translation && dbLang !== 'jp' && dbLang !== 'ja') {
      translation = translations.find((t) => t.lang?.toLowerCase() === 'jp' || t.lang?.toLowerCase() === 'ja');
    }

    // 5. Use first available if still nothing
    if (!translation && translations.length > 0) {
      translation = translations[0];
    }

    if (translation) {
      // Filter out null/empty fields from translation to preserve master data if translation is incomplete
      const cleanTranslatedFields = Object.fromEntries(
        Object.entries(translation).filter(([key, v]) => {
          return !['id', 'job_posting_id', 'lang', 'created_at', 'updated_at'].includes(key) && v !== null && v !== '';
        }),
      );

      // Merge translated fields into master job object
      return { ...job, ...cleanTranslatedFields } as Job;
    }
    return job as Job;
  }

  async getRecommendedJobs(lang: string = 'en') {
    try {
      const { data, error } = await this.supabase
        .from('job_postings')
        .select(
          `
          *,
          job_posting_translations(*),
          companies!inner(*, companies_translation(*)),
          company_branches(*),
          job_photos(id, image)
        `,
        )
        .eq('status', 'active')
        .eq('recommended', true)
        .eq('companies.company_status', 'active')
        .is('companies.deleted_at', null)
        .limit(5);

      if (error) throw new Error(error.message);
      return data?.map((job) => this.flattenJob(job, lang)) || [];
    } catch (err) {
      console.error('[jobService.getRecommendedJobs] Error:', err);
      throw err instanceof Error ? err : new Error(String(err));
    }
  }

  async getRecentJobs(lang: string = 'en') {
    try {
      const { data, error } = await this.supabase
        .from('job_postings')
        .select(
          `
          *,
          job_posting_translations(*),
          companies!inner(*, companies_translation(*)),
          company_branches(*),
          job_photos(id, image)
        `,
        )
        .eq('status', 'active')
        .eq('companies.company_status', 'active')
        .is('companies.deleted_at', null)
        .order('created_at', { ascending: false })
        .limit(5);

      if (error) throw new Error(error.message);
      return data?.map((job) => this.flattenJob(job, lang)) || [];
    } catch (err) {
      console.error('[jobService.getRecentJobs] Error:', err);
      throw err instanceof Error ? err : new Error(String(err));
    }
  }

  async getJobBanner() {
    try {
      const { data, error } = await this.supabase
        .from('job_banner')
        .select('id, image')
        .order('sort', { ascending: true });

      if (error) {
        console.error('[jobService.getJobBanner] Error:', error);
        throw error;
      }

      return data;
    } catch (error) {
      console.error('[jobService.getJobBanner] Error:', error);
      throw error;
    }
  }

  async getJobDetail(jobId: string, lang: string = 'en') {
    try {
      const { data, error } = await this.supabase
        .from('job_postings')
        .select(
          `
          *,
          job_posting_translations(*),
          companies!inner(*, companies_translation(*)),
          company_branches(*),
          job_photos(id, image, sort)
        `,
        )
        .eq('id', jobId)
        .eq('status', 'active')
        .eq('companies.company_status', 'active')
        .is('companies.deleted_at', null)
        .maybeSingle();

      if (error) {
        if (error.code === 'PGRST116') return null;
        throw new Error(error.message);
      }
      if (!data) {
        throw new Error('Job not found or is currently inactive');
      }
      return this.flattenJob(data, lang);
    } catch (err) {
      console.error('[jobService.getJobDetail] Error:', err);
      throw err instanceof Error ? err : new Error(String(err));
    }
  }

  async getJobsByCompanyId(companyId: string, lang: string = 'en') {
    try {
      const { data, error } = await this.supabase
        .from('job_postings')
        .select(
          `
          *,
          job_posting_translations(*),
          companies!inner(*, companies_translation(*)),
          company_branches(*),
          job_photos(id, image)
        `,
        )
        .eq('company_id', companyId)
        .eq('status', 'active')
        .eq('companies.company_status', 'active')
        .is('companies.deleted_at', null)
        .order('created_at', { ascending: false });

      if (error) throw new Error(error.message);
      return data?.map((job) => this.flattenJob(job, lang)) || [];
    } catch (err) {
      console.error('[jobService.getJobsByCompanyId] Error:', err);
      throw err instanceof Error ? err : new Error(String(err));
    }
  }

  async getArchivedJobIds(userId: string): Promise<string[]> {
    try {
      const { data, error } = await this.supabase
        .from('job_archive' as unknown as 'job_postings')
        .select('job_id')
        .eq('user_id', userId);

      if (error) throw error;
      // Extract job IDs as strings (UUIDs)
      const archiveItems = data as unknown as { job_id: string }[];
      return archiveItems?.map((item) => item.job_id).filter((id): id is string => id != null && id !== '') || [];
    } catch (error) {
      console.error('[jobService.getArchivedJobIds] Error:', error);
      throw error;
    }
  }

  async getArchivedJobs(userId: string, lang: string = 'en') {
    try {
      const { data: archiveData, error: archiveError } = await this.supabase
        .from('job_archive' as unknown as 'job_postings')
        .select('job_id')
        .eq('user_id', userId);

      if (archiveError) throw archiveError;
      if (!archiveData || archiveData.length === 0) return [];

      // Extract job IDs as strings (UUIDs)
      const jobIds = (archiveData as unknown as { job_id: string }[])
        .map((item) => item.job_id)
        .filter((id): id is string => id != null && id !== '');

      if (jobIds.length === 0) return [];

      const { data, error } = await this.supabase
        .from('job_postings')
        .select(
          `
          *,
          job_posting_translations(*),
          companies!inner(*, companies_translation(*)),
          company_branches(*),
          job_photos(id, image)
        `,
        )
        .in('id', jobIds)
        .eq('status', 'active') // Changed 'active' table field to 'status' to match other queries
        .eq('companies.company_status', 'active')
        .is('companies.deleted_at', null);

      if (error) throw error;
      return data?.map((job) => this.flattenJob(job, lang)) || [];
    } catch (error) {
      console.error('[jobService.getArchivedJobs] Error:', error);
      throw error;
    }
  }

  async archiveJob(jobId: string, userId: string) {
    try {
      const { data, error } = await (
        this.supabase.from('job_archive' as unknown as 'job_postings') as unknown as {
          insert: (values: object) => { select: () => { single: () => Promise<{ data: unknown; error: unknown }> } };
        }
      )
        .insert({
          job_id: jobId,
          user_id: userId,
        })
        .select()
        .single();

      if (error) throw error;
      return data;
    } catch (error) {
      console.error('[jobService.archiveJob] Error:', error);
      throw error;
    }
  }

  async unarchiveJob(jobId: string, userId: string) {
    try {
      const { error } = await this.supabase
        .from('job_archive' as unknown as 'job_postings')
        .delete()
        .eq('job_id', jobId)
        .eq('user_id', userId);

      if (error) throw error;
      return true;
    } catch (error) {
      console.error('[jobService.unarchiveJob] Error:', error);
      throw error;
    }
  }

  async isJobArchived(jobId: string, userId: string): Promise<boolean> {
    try {
      const { data, error } = await this.supabase
        .from('job_archive' as unknown as 'job_postings')
        .select('id')
        .eq('job_id', jobId)
        .eq('user_id', userId)
        .maybeSingle();

      if (error) throw error;
      return !!data;
    } catch (error) {
      console.error('[jobService.isJobArchived] Error:', error);
      throw error;
    }
  }
}
