import { ref, watch } from 'vue';
import { AuthService } from '~/services/auth';
import { ProfileService } from '~/services/profile';
import type { Education, ProfileForm } from '~/types/profile';
import { useAuthStore } from '@/stores/auth';

const authService = new AuthService();
const profileService = new ProfileService();

const profileComplete = ref(true);
const loading = ref(false);
let profileWatcher: ReturnType<typeof watch> | undefined;

const evaluateProfileCompletion = async (authStoreToken: string | undefined) => {
  if (!authStoreToken) {
    profileComplete.value = true;
    return;
  }

  loading.value = true;
  try {
    const profileData = await authService.getProfile();
    const educationData = await profileService.getAllEducation({ page: 1, pageSize: 1000 });
    const profile = profileData?.data as ProfileForm | undefined;
    const education = (educationData?.data as Education[]) ?? [];

    const isIncomplete =
      education.length === 0 ||
      !profile?.picture ||
      !profile?.full_name ||
      !profile?.birth_place ||
      !profile?.birth_date ||
      !profile?.phone ||
      !profile?.gender ||
      !profile?.marital_status ||
      !profile?.nationality ||
      !profile?.address ||
      !profile?.province ||
      !profile?.city ||
      !profile?.postal_code;

    profileComplete.value = !isIncomplete;
  } catch (err) {
    console.warn('[useProfileCompletion] Error fetching profile', err);
    profileComplete.value = true;
  } finally {
    loading.value = false;
  }
};

export const useProfileCompletion = () => {
  const authStore = useAuthStore();

  if (!profileWatcher) {
    profileWatcher = watch(
      () => authStore.token,
      (token) => {
        if (token) {
          evaluateProfileCompletion(token);
        } else {
          profileComplete.value = true;
        }
      },
      { immediate: true },
    );
  }

  const refresh = () => evaluateProfileCompletion(authStore.token);

  return {
    isComplete: profileComplete,
    loading,
    refresh,
  };
};
