import type { CompanyJob, CompanyJobDetail, JobListFilters, JobListResult } from '~/types/job-lists';
import { useSupabase } from '~/composables/useSupabase';

// Read-only access to `company_jobs` for the public Job Lists page.
// Ported from kb-employer (service/job-lists.ts + CompanyJobService.fetchJobDetailById);
// all write/upload methods were dropped since candidates never edit these rows.

const TABLE = 'company_jobs';

// `company_jobs` doesn't store the company's name/logo — join them from `companies`.
const SELECT_WITH_COMPANY = '*, company:companies(id, company_name, company_logo)';

type Row = Record<string, unknown>;

export class JobListService {
  private get supabase() {
    return useSupabase();
  }

  // Flattens the embedded `company` relation onto `company_name` / `company_logo`.
  private hydrateCompany(row: Row): CompanyJob {
    const { company, ...job } = row as Row & { company?: Row | null };
    return {
      ...job,
      company_name: (company?.company_name as string) ?? (job.company_name as string),
      company_logo: (company?.company_logo as string) ?? (job.company_logo as string),
    } as CompanyJob;
  }

  // Public listing: filter + paginate (published, not soft-deleted).
  async getAllJobs(filters: JobListFilters = {}): Promise<JobListResult> {
    const {
      industry,
      jobTitle,
      jobType,
      prefecture,
      city,
      keyword,
      recommended,
      page = 1,
      limit = 20,
      sortBy = 'newest',
    } = filters;

    let query = this.supabase
      .from(TABLE)
      .select(SELECT_WITH_COMPANY, { count: 'exact' })
      .eq('status', 'published')
      .is('deleted_at', null);

    if (industry) query = query.eq('industry', industry);
    if (jobTitle) query = query.eq('job_name', jobTitle);
    if (jobType) query = query.eq('job_type', jobType);
    if (prefecture) {
      query = Array.isArray(prefecture) ? query.in('prefecture', prefecture) : query.eq('prefecture', prefecture);
    }
    if (city) query = query.eq('city', city);
    if (recommended !== undefined) query = query.eq('recommended', recommended);
    if (keyword) {
      // Strip characters that would break PostgREST's `or()` syntax.
      const safe = keyword.replace(/[,()%*]/g, ' ').trim();
      if (safe) query = query.or(`title.ilike.%${safe}%,job_name.ilike.%${safe}%`);
    }

    if (sortBy === 'popular') {
      query = query.order('recruitment_count', { ascending: false, nullsFirst: false });
    } else if (sortBy === 'recommended') {
      query = query.order('recommended', { ascending: false });
    }

    const from = (page - 1) * limit;
    const to = from + limit - 1;

    const { data, error, count } = await query.order('created_at', { ascending: false }).range(from, to);

    if (error) throw error;

    return {
      data: ((data || []) as Row[]).map((row) => this.hydrateCompany(row)),
      total: count || 0,
      page,
      limit,
    };
  }

  // Distinct values for the filter dropdowns. Scoped to published jobs so a
  // visitor can't pick an option that only exists on a draft (→ zero results).
  private async getDistinct(column: 'industry' | 'job_name' | 'prefecture'): Promise<string[]> {
    const { data, error } = await this.supabase
      .from(TABLE)
      .select(column)
      .not(column, 'is', null)
      .eq('status', 'published')
      .is('deleted_at', null);

    if (error) throw error;

    return Array.from(new Set(((data || []) as Row[]).map((row) => row[column] as string).filter(Boolean)));
  }

  getDistinctIndustries() {
    return this.getDistinct('industry');
  }

  getDistinctJobTitles() {
    return this.getDistinct('job_name');
  }

  getDistinctPrefectures() {
    return this.getDistinct('prefecture');
  }

  // Detail page — ported verbatim from kb-employer CompanyJobService.fetchJobDetailById
  // (same field formatting/fallback labels, so the page renders identically).
  async getJobDetailById(id: string, isPreview: boolean = false): Promise<CompanyJobDetail | null> {
    const { data: rawData, error } = await this.supabase
      .from('company_jobs')
      .select(
        `
        *,
        companies (
          company_name,
          company_logo,
          industry_sector,
          city,
          prefecture,
          company_website,
          established_year,
          no_employee_start,
          no_employee_end,
          company_features,
          company_address,
          maps
        )
      `,
      )
      .eq('id', id)
      .maybeSingle();

    if (error) {
      throw error;
    }

    const data = rawData as Record<string, unknown> | null;

    // Gatekeeping: Response kosong atau soft-deleted
    if (!data || data.deleted_at !== null) {
      return null;
    }

    // Untuk publik umum: status wajib 'published'. Jika preview (oleh pemilik lowongan), izinkan status apa pun kecuali deleted
    if (!isPreview && data.status !== 'published') {
      return null;
    }

    const companyData = data.companies as Record<string, unknown> | null;

    // Formatting employee count (range or single number)
    let employeeCount: string | null = null;
    const empStart = companyData?.no_employee_start;
    const empEnd = companyData?.no_employee_end;
    if (empStart && empEnd) {
      employeeCount = `${empStart} ~ ${empEnd}人のメンバー`;
    } else if (empStart) {
      employeeCount = `${empStart}人のメンバー`;
    } else if (empEnd) {
      employeeCount = `${empEnd}人のメンバー`;
    }

    // Formatting established year/date
    let establishedDate: string | null = null;
    if (companyData?.established_year) {
      const d = new Date(String(companyData.established_year));
      if (!isNaN(d.getTime())) {
        const year = d.getFullYear();
        const month = String(d.getMonth() + 1).padStart(2, '0');
        establishedDate = `${year}/${month}に設立`;
      } else {
        establishedDate = `${companyData.established_year}に設立`;
      }
    }

    return {
      id: String(data.id || ''),
      company_id: String(data.company_id || ''),
      status: data.status as 'pending' | 'rejected' | 'published' | 'unpublished',
      deleted_at: (data.deleted_at as string) || null,
      recommended: Boolean(data.recommended),
      image_banner: (data.image_banner as string) || null,
      title: String(data.title || ''),
      job_type: (data.job_type as string) || null,
      prefecture: (data.prefecture as string) || null,
      city: (data.city as string) || null,
      salary_start: typeof data.salary_start === 'number' ? data.salary_start : null,
      salary_end: typeof data.salary_end === 'number' ? data.salary_end : null,
      working_hour_start: (data.working_hour_start as string) || null,
      working_hour_end: (data.working_hour_end as string) || null,
      working_hours: Array.isArray(data.working_hours) ? (data.working_hours as string[]) : null,
      holiday_count: typeof data.holiday_count === 'number' ? data.holiday_count : null,
      required_qualifications: (data.required_qualifications as string) || null,
      expected_japanese_level: (data.expected_japanese_level as string) || null,
      expected_candidate: (data.expected_candidate as string) || null,
      what_we_do: (data.what_we_do as string) || null,
      label_field_what_we_do: String(data.label_field_what_we_do || 'なにをやっているのか'),
      why_we_do: (data.why_we_do as string) || null,
      label_field_why_we_do: String(data.label_field_why_we_do || 'なぜやるのか'),
      how_we_do: (data.how_we_do as string) || null,
      label_field_how_we_do: String(data.label_field_how_we_do || 'どうやっているのか'),
      a_new_team_member: (data.a_new_team_member as string) || null,
      label_field_a_new_team_member: String(data.label_field_a_new_team_member || 'こんなことやります'),
      company: {
        name: String(companyData?.company_name || ''),
        logo: (companyData?.company_logo as string) || null,
        industry: (companyData?.industry_sector as string) || null,
        location: [companyData?.prefecture, companyData?.city].filter(Boolean).map(String).join(' ') || null,
        website_url: (companyData?.company_website as string) || null,
        established_date: establishedDate,
        employee_count: employeeCount,
        tagline: (companyData?.company_features as string) || null,
        address_detail: (companyData?.company_address as string) || null,
        map_url: (companyData?.maps as string) || null,
      },
    };
  }
}
