import { ref } from 'vue';
import { useAuthStore } from '~/stores/auth';
import { useSupabase } from '~/composables/useSupabase';
import { ProfileService } from '~/services/profile';
import { AuthService } from '~/services/auth';
import type { ProfileForm, Education } from '~/types/profile';
import type { JobApplicationStatus } from '~/types/jobApplication';

export interface ApplicationEligibility {
  canApply: boolean;
  isProfileComplete: boolean;
  hasCv: boolean;
  missingFields: string[];
  activeApplicationId?: string | null;
  hasActiveApplication?: boolean;
}

export const useJobApplicationGuard = () => {
  const authStore = useAuthStore();
  const supabase = useSupabase();
  const profileService = new ProfileService();
  const authService = new AuthService();

  const checking = ref(false);

  // Status penolakan final yang mengizinkan kandidat melamar ulang
  const finalStatuses: JobApplicationStatus[] = [
    'review_rejected',
    'coordinator_interview_rejected',
    'company_interview_rejected',
    'document_rejected',
  ];

  const checkEligibility = async (jobId?: string): Promise<ApplicationEligibility> => {
    checking.value = true;
    const missing: string[] = [];

    try {
      if (!authStore.isAuthenticated || !authStore.user?.id) {
        return {
          canApply: false,
          isProfileComplete: false,
          hasCv: false,
          missingFields: ['auth_required'],
          hasActiveApplication: false,
        };
      }

      const userId = authStore.user.id;

      // 1. Validasi kelengkapan profil, riwayat pendidikan, status CV, dan lamaran aktif
      const [profileRes, eduRes, cvRes, existingAppRes] = await Promise.all([
        authService.getProfile(),
        profileService.getAllEducation({ page: 1, pageSize: 10 }),
        supabase.from('generated_cv').select('id').eq('profiles_id', userId).maybeSingle(),
        jobId
          ? supabase
              .from('job_applications')
              .select('id, status')
              .eq('job_id', jobId)
              .eq('user_id', userId)
              .order('created_at', { ascending: false })
              .limit(1)
              .maybeSingle()
          : Promise.resolve({ data: null, error: null }),
      ]);

      const rawProfileRes = profileRes as { data?: unknown } | null;
      const rawCvRes = cvRes as { data?: { id?: string } | null } | null;
      const rawExistingAppRes = existingAppRes as { data?: { id: string; status: JobApplicationStatus } | null } | null;

      const profile = rawProfileRes?.data as unknown as ProfileForm | undefined;
      const educations = (eduRes?.data as Education[]) ?? [];

      if (!profile?.picture) missing.push('picture');
      if (!profile?.full_name) missing.push('full_name');
      if (!profile?.birth_date) missing.push('birth_date');
      if (!profile?.phone) missing.push('phone');
      if (!profile?.gender) missing.push('gender');
      if (!profile?.address) missing.push('address');
      if (!profile?.province) missing.push('province');
      if (!profile?.city) missing.push('city');
      if (educations.length === 0) missing.push('education');

      const isProfileComplete = missing.length === 0;

      // 2. Cek status ketersediaan CV (uploaded CV atau generated CV)
      const hasUploadedCv = Boolean((authStore.user as { cv?: string })?.cv || profile?.cv);
      const cvData = rawCvRes?.data;
      const hasGeneratedCv = Boolean(cvData?.id);
      const hasCv = hasUploadedCv || hasGeneratedCv;

      if (!hasCv) {
        missing.push('cv_document');
      }

      // 3. Cek duplikasi lamaran aktif
      const existingApp = rawExistingAppRes?.data;
      const hasActiveApplication = Boolean(existingApp && !finalStatuses.includes(existingApp.status));

      return {
        canApply: isProfileComplete && hasCv && !hasActiveApplication,
        isProfileComplete,
        hasCv,
        missingFields: missing,
        activeApplicationId: hasActiveApplication ? existingApp?.id : null,
        hasActiveApplication,
      };
    } catch (err) {
      console.error('[useJobApplicationGuard] Error checking eligibility:', err);
      return {
        canApply: false,
        isProfileComplete: false,
        hasCv: false,
        missingFields: ['error_checking'],
        hasActiveApplication: false,
      };
    } finally {
      checking.value = false;
    }
  };

  return {
    checking,
    checkEligibility,
  };
};
