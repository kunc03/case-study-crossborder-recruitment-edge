import type { Education, ProfileForm, WorkExperience } from '~/types/profile';

export class ProfileService {
  private get supabase() {
    return useSupabase();
  }

  async updateProfile(payload: ProfileForm) {
    const profile = JSON.parse(localStorage.getItem('user') || '{}');
    const id = profile?.id;

    if (!id) {
      throw new Error('User ID not found in localStorage');
    }

    const { age, email, ...safePayload } = payload;

    const { data, error } = await this.supabase.from('profiles').update(safePayload).eq('id', id).select();

    if (error) {
      console.error('Update profile failed:', error.message);
      throw error;
    }

    return data;
  }

  async getAllEducation(payload: { page: number; pageSize: number }) {
    const {
      data: { user },
    } = await this.supabase.auth.getUser();
    if (!user?.id) return { data: [], count: 0 };

    return this.supabase
      .from('profile_educations')
      .select('*', { count: 'exact' })
      .eq('user_id', user.id)
      .range((payload.page - 1) * payload.pageSize, payload.page * payload.pageSize - 1)
      .order('graduation_year', { ascending: false });
  }

  createEducation(payload: Education) {
    return this.supabase.from('profile_educations').insert(payload);
  }

  updateEducation(payload: Education) {
    return this.supabase.from('profile_educations').update(payload).eq('id', payload.id);
  }

  deleteEducation(payload: { id: string }) {
    return this.supabase.from('profile_educations').delete().eq('id', payload.id);
  }

  createWorkExperience(payload: WorkExperience) {
    return this.supabase.from('profile_work_experiences').insert(payload);
  }

  updateWorkExperience(payload: WorkExperience) {
    return this.supabase.from('profile_work_experiences').update(payload).eq('id', payload.id);
  }

  async getAllWorkExperience(payload: { page: number; pageSize: number }) {
    const {
      data: { user },
    } = await this.supabase.auth.getUser();
    if (!user?.id) return { data: [], count: 0 };

    return this.supabase
      .from('profile_work_experiences')
      .select('*', { count: 'exact' })
      .eq('user_id', user.id)
      .range((payload.page - 1) * payload.pageSize, payload.page * payload.pageSize - 1)
      .order('start_date', { ascending: false });
  }

  deleteWorkExperience(payload: { id: string }) {
    return this.supabase.from('profile_work_experiences').delete().eq('id', payload.id);
  }
}
