<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { AuthService } from '~/services/auth';
import { ProfileService } from '~/services/profile';
import type { Education, ProfileForm } from '~/types/profile';

const authService = new AuthService();
const profileService = new ProfileService();
const profile = ref<Partial<ProfileForm>>({});
const education = ref<Education[]>([]);
const showDialog = ref(false);
const authStore = useAuthStore();

const loadProfileData = async () => {
  try {
    const profileData = await authService.getProfile();
    const educationData = await profileService.getAllEducation({ page: 1, pageSize: 1000 });

    profile.value = profileData?.data || {};
    education.value = educationData?.data ?? [];

    if (
      education.value.length === 0 ||
      !profile.value.picture ||
      !profile.value.full_name ||
      !profile.value.birth_place ||
      !profile.value.birth_date ||
      !profile.value.phone ||
      !profile.value.gender ||
      !profile.value.marital_status ||
      !profile.value.nationality ||
      !profile.value.address ||
      !profile.value.province ||
      !profile.value.city ||
      !profile.value.postal_code
    ) {
      showDialog.value = true;
    } else {
      showDialog.value = false;
    }
  } catch (err) {
    console.warn('Get profile failed:', err);
    showDialog.value = false;
  }
};

watch(
  () => authStore.token,
  async (token) => {
    if (token) {
      await loadProfileData();
    } else {
      showDialog.value = false;
      profile.value = {};
      education.value = [];
    }
  },
  { immediate: true },
);
</script>

<template>
  <div
    v-if="showDialog"
    class="bg-primary-800 fixed top-24 left-1/2 z-40 w-[calc(100%-2.5rem)] max-w-[718px] -translate-x-1/2 rounded-2xl p-2"
  >
    <div class="flex items-center justify-between">
      <p class="flex items-center gap-2 text-[12px] text-white md:px-[6px] md:text-sm">
        <span><IconWarning /></span> {{ $t('auth.profile_incomplete.message') }}
      </p>
      <div class="flex flex-nowrap justify-end whitespace-nowrap">
        <PButton
          :label="$t('auth.profile_incomplete.button')"
          class="text-primary-500 bg-white"
          @click="$router.push('/profile')"
        />
      </div>
    </div>
  </div>
</template>
