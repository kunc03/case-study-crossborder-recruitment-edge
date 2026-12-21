import type { CompanyViolation } from '~/types/violation';

export class ViolationService {
  private get supabase() {
    return useSupabase();
  }

  async getMyViolations(userId: string): Promise<CompanyViolation[]> {
    const { data, error } = await this.supabase
      .from('company_violations')
      .select(
        `
        *,
        employee:company_employees!inner (
          id,
          employee_name,
          employee_email,
          photo_url,
          profile_id
        ),
        creator:profiles!company_violations_created_by_fkey (
          id,
          full_name
        )
      `,
      )
      .eq('employee.profile_id', userId)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error fetching my violations:', error);
      throw error;
    }

    return (data as unknown as CompanyViolation[]) || [];
  }
}
