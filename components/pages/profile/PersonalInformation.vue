<script setup lang="ts">
import { useProfileStore } from '~/stores/profile';
import { useGeneratedCvStore } from '~/stores/generatedCv';
import type { ProfileForm } from '~/types/profile';
import { calculateAge } from '~/utils/util';
import { getImageUrl } from '~/composables/useSupabase';
import type { ComponentPublicInstance } from 'vue';
import { usePermission } from '~/composables/usePermission';
import type { Profile } from '~/types/auth';
import GenerateCVForm from './form/GenerateCVForm.vue';

const profileStore = useProfileStore();
const generatedCvStore = useGeneratedCvStore();
const authStore = useAuthStore();
const userData = computed(() => authStore.user || ({} as ProfileForm));
const editProfile = ref(false);
const { t } = useI18n();
const { loading: authLoading } = storeToRefs(authStore);
const { loading: profileLoading } = storeToRefs(useProfileStore());
const toast = useToast();
const { can } = usePermission();
const generateCVFormRef = ref<InstanceType<typeof GenerateCVForm> | null>(null);

const items = computed(() => [
  {
    key: 'full_name',
    label: t('profile.personal_info.full_name'),
    value: userData.value.full_name || '-',
  },
  {
    key: 'birth_place',
    label: t('profile.personal_info.birth_place'),
    value: userData.value.birth_place || '-',
  },
  {
    key: 'birth_date',
    label: t('profile.personal_info.birth_date'),
    value: userData.value.birth_date || '-',
  },
  {
    key: 'age',
    label: t('profile.personal_info.age'),
    value: userData.value.birth_date
      ? calculateAge(
          typeof userData.value.birth_date === 'string'
            ? userData.value.birth_date
            : (userData.value.birth_date as Date).toISOString(),
        )
      : '-',
  },
  {
    key: 'gender',
    label: t('profile.personal_info.gender'),
    value:
      userData.value.gender == 'male'
        ? t('profile.personal_info.form.gender_options.male')
        : userData.value.gender == 'female'
          ? t('profile.personal_info.form.gender_options.female')
          : '-',
  },
  {
    key: 'phone',
    label: t('profile.personal_info.phone'),
    value: userData.value.phone || '-',
  },
  {
    key: 'email',
    label: t('profile.personal_info.email'),
    value: userData.value.email || '-',
  },
  {
    key: 'line_id',
    label: t('profile.personal_info.line_id'),
    value: userData.value.line_id || '-',
  },
  {
    key: 'marital_status',
    label: t('profile.personal_info.marital_status'),
    value:
      userData.value.marital_status == 'married'
        ? t('profile.personal_info.form.marital_options.married')
        : userData.value.marital_status == 'single'
          ? t('profile.personal_info.form.marital_options.single')
          : '-',
  },
  {
    key: 'nationality',
    label: t('profile.personal_info.nationality'),
    value: userData.value.nationality || '-',
  },
]);

const address = computed(() => [
  {
    key: 'address',
    label: t('profile.personal_info.address_title'),
    value: userData.value.address || '-',
  },
  {
    key: 'province',
    label: t('profile.personal_info.province'),
    value: userData.value.province || '-',
  },
  {
    key: 'city',
    label: t('profile.personal_info.city'),
    value: userData.value.city || '-',
  },
  {
    key: 'postal_code',
    label: t('profile.personal_info.postal_code'),
    value: userData.value.postal_code || '-',
  },
]);

const socialMedia = computed(() => [
  {
    icon: 'line',
    label: userData.value.line_id || '-',
  },
  {
    icon: 'instagram',
    label: userData.value.instagram || '-',
  },
  {
    icon: 'x',
    label: userData.value.x || '-',
  },
  {
    icon: 'facebook',
    label: userData.value.facebook || '-',
  },
  {
    icon: 'linkedin',
    label: userData.value.linkedin || '-',
  },
]);

const handleEditProfile = () => {
  editProfile.value = !editProfile.value;
};

const deleteCV = async () => {
  try {
    const cvPath = userData.value.cv;
    if (cvPath && typeof cvPath === 'string') {
      const supabase = useSupabase();
      await supabase.storage.from('Uploads').remove([cvPath]);
    }
    await profileStore.updateProfile({ id: userData.value.id, cv: null } as ProfileForm);
    authStore.setUser({ ...userData.value, cv: null } as Profile);
    toast.add({
      severity: 'success',
      summary: 'Success',
      detail: t('profile.personal_info.cv_deleted'),
      life: 3000,
    });
  } catch {
    toast.add({
      severity: 'error',
      summary: 'Error',
      detail: t('profile.personal_info.cv_delete_failed'),
      life: 3000,
    });
  }
};

const deleteGeneratedCV = async () => {
  try {
    const cvPath = userData.value.generated_cv;
    if (cvPath && typeof cvPath === 'string') {
      const supabase = useSupabase();
      await supabase.storage.from('Uploads').remove([cvPath]);
    }
    await profileStore.updateProfile({ id: userData.value.id, generated_cv: null } as ProfileForm);
    authStore.setUser({ ...userData.value, generated_cv: null } as Profile);
    toast.add({
      severity: 'success',
      summary: 'Success',
      detail: t('profile.personal_info.generated_cv_deleted'),
      life: 3000,
    });
  } catch {
    toast.add({
      severity: 'error',
      summary: 'Error',
      detail: t('profile.personal_info.generated_cv_delete_failed'),
      life: 3000,
    });
  }
};

const formRef = ref<(ComponentPublicInstance & { submitForm: () => void }) | null>(null);

const handleSave = async () => {
  try {
    await formRef.value?.submitForm();
  } catch (error) {
    console.error('Submit gagal:', error);
  }
};

const downloadCV = async () => {
  const cvPath = userData.value.cv;
  if (!cvPath || typeof cvPath !== 'string') return;

  try {
    // Generate temporary signed URL with 60s expiration to prevent unauthorized public access
    const signedUrl = await getSignedFileUrl(cvPath, 60);

    if (!signedUrl) {
      throw new Error('Failed to generate signed URL');
    }

    const response = await fetch(signedUrl); // Fetch document with signed authentication token
    if (!response.ok) {
      throw new Error('Failed to fetch CV file');
    }

    const blob = await response.blob();
    const blobUrl = window.URL.createObjectURL(blob);
    const fileName = (cvPath as string).split('/').pop() || 'cv.pdf';

    const link = document.createElement('a');
    link.href = blobUrl;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    window.URL.revokeObjectURL(blobUrl);
  } catch (error) {
    console.error('Error downloading CV:', error);
    // Display user-friendly localized toast instead of raw JSON error
    toast.add({
      severity: 'error',
      summary: 'Error',
      detail: t('profile.personal_info.file_access_error'),
      life: 3000,
    });
  }
};

const downloadGeneratedCV = async () => {
  const cvPath = userData.value.generated_cv;
  if (!cvPath || typeof cvPath !== 'string') return;

  try {
    // Generate temporary signed URL with 60s expiration to protect private generated CV
    const signedUrl = await getSignedFileUrl(cvPath, 60);

    if (!signedUrl) {
      throw new Error('Failed to generate signed URL');
    }

    const response = await fetch(signedUrl); // Fetch document with signed authentication token
    if (!response.ok) {
      throw new Error('Failed to fetch CV file');
    }

    const blob = await response.blob();
    const blobUrl = window.URL.createObjectURL(blob);
    const fileName = (cvPath as string).split('/').pop() || 'generated-cv.pdf';

    const link = document.createElement('a');
    link.href = blobUrl;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    window.URL.revokeObjectURL(blobUrl);
  } catch (error) {
    console.error('Error downloading Generated CV:', error);
    // Display user-friendly localized toast instead of raw JSON error
    toast.add({
      severity: 'error',
      summary: 'Error',
      detail: t('profile.personal_info.file_access_error'),
      life: 3000,
    });
  }
};

const handleGenerateCV = async () => {
  generatedCvStore.showModal = true;
};

const route = useRoute();

onMounted(() => {
  const saved = localStorage.getItem('user');
  if (saved && !authStore.user) {
    authStore.setUser(JSON.parse(saved));
  }

  // Jika navigasi dari peringatan Apply Job (?edit=true), otomatis buka form edit profil
  if (route.query.edit === 'true') {
    editProfile.value = true;
  }
});

const handleCloseClick = (closeCallback: () => void) => {
  if (generateCVFormRef.value?.handleCloseButton()) {
    closeCallback();
  }
};

// Change Email Modal State and Actions
const showChangeEmailModal = ref(false);
const newEmailInput = ref('');
const changeEmailLoading = ref(false);
const changeEmailError = ref<string | null>(null);
const changeEmailSuccess = ref(false);
const lastSubmittedEmail = ref('');

const openChangeEmailModal = () => {
  newEmailInput.value = '';
  changeEmailError.value = null;
  changeEmailSuccess.value = false;
  lastSubmittedEmail.value = '';
  showChangeEmailModal.value = true;
};

const closeChangeEmailModal = () => {
  if (changeEmailLoading.value) return;
  showChangeEmailModal.value = false;
  newEmailInput.value = '';
  changeEmailError.value = null;
  changeEmailSuccess.value = false;
};

const handleSendChangeEmail = async () => {
  const currentEmail = (userData.value.email || '').trim().toLowerCase();
  const newEmail = newEmailInput.value.trim().toLowerCase();

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!newEmail || !emailRegex.test(newEmail)) {
    changeEmailError.value = t('profile.personal_info.email_invalid');
    return;
  }

  if (newEmail === currentEmail) {
    changeEmailError.value = t('profile.personal_info.email_same');
    return;
  }

  changeEmailLoading.value = true;
  changeEmailError.value = null;

  try {
    const supabase = useSupabase();
    const { error } = await supabase.auth.updateUser(
      { email: newEmail },
      { emailRedirectTo: window.location.origin + '/profile' },
    );

    if (error) {
      changeEmailError.value = error.message;
      return;
    }

    lastSubmittedEmail.value = newEmail;
    changeEmailSuccess.value = true;
  } catch (err: unknown) {
    // Type narrowing to handle unknown error safely without using any
    const message = err instanceof Error ? err.message : 'Failed to request email change';
    changeEmailError.value = message;
  } finally {
    changeEmailLoading.value = false;
  }
};
</script>

<template>
  <PCard class="p-5">
    <template #title>
      <div v-if="authLoading.getProfile" class="flex items-center justify-between border-b pb-8">
        <PSkeleton width="12rem" height="2rem" />
        <PSkeleton width="8rem" height="3rem" class="hidden md:block" />
      </div>
      <div v-else class="border-line-300 flex items-center justify-between border-b pb-8 font-bold">
        <p class="text-[4vw] sm:text-2xl">
          {{ !editProfile ? $t('profile.personal_info.title') : $t('profile.personal_info.edit_profile') }}
        </p>
        <template v-if="can('users_edit')">
          <PButton
            v-if="!editProfile"
            :label="$t('profile.personal_info.edit_button')"
            class="!hidden h-[7.5vw] w-auto !text-[2vw] sm:!text-[14px] md:!flex md:h-12 md:w-36"
            @click="handleEditProfile"
          >
            <template #icon>
              <IconEdit class="h-[4.167vw] w-[4.167vw] text-white sm:h-5 sm:w-5" />
            </template>
          </PButton>
          <div v-else class="!hidden items-center gap-3 md:!flex">
            <PButton
              :label="$t('profile.personal_info.cancel')"
              :loading="profileLoading.save"
              class="text-primary-500 border-primary-500 h-[7.5vw] min-w-[15vw] border bg-white md:h-12 md:min-w-24"
              @click="handleEditProfile"
            />
            <PButton
              :label="profileLoading.save ? $t('profile.personal_info.saving') : $t('profile.personal_info.save')"
              :loading="profileLoading.save"
              class="h-[7.5vw] min-w-[15vw] md:h-12 md:min-w-24"
              @click="handleSave"
            />
          </div>
        </template>
      </div>
    </template>
    <template #content>
      <div v-if="authLoading.getProfile && !editProfile" class="flex flex-col gap-10 pt-5 md:flex-row">
        <PSkeleton shape="circle" size="6rem" class="flex-none" />
        <div class="flex w-full flex-col">
          <div class="grid grid-cols-1 gap-[3.125vw] md:grid-cols-4 md:gap-5">
            <div v-for="i in 10" :key="i" class="flex flex-col gap-2">
              <PSkeleton width="5rem" height="1rem" />
              <PSkeleton width="8rem" height="1.25rem" />
            </div>
          </div>
          <hr class="text-line-300 my-5 w-full" />
          <div class="grid grid-cols-1 gap-[3.125vw] md:grid-cols-4 md:gap-5">
            <div v-for="i in 4" :key="i" class="flex flex-col gap-2">
              <PSkeleton width="5rem" height="1rem" />
              <PSkeleton width="10rem" height="1.25rem" />
            </div>
          </div>
          <hr class="text-line-300 my-5 w-full" />
          <div class="flex flex-col gap-5">
            <PSkeleton width="6rem" height="1rem" />
            <div class="flex flex-col gap-4 md:flex-row">
              <PSkeleton v-for="i in 5" :key="i" width="8rem" height="1.25rem" />
            </div>
          </div>
          <hr class="text-line-300 my-5 w-full" />
          <div class="flex flex-col gap-6">
            <div v-for="i in 3" :key="i" class="flex flex-col gap-3">
              <PSkeleton width="10rem" height="1rem" />
              <PSkeleton width="100%" height="3rem" class="rounded-lg" />
            </div>
          </div>
        </div>
      </div>
      <div v-else-if="!editProfile" class="flex flex-col gap-10 pt-5 md:flex-row">
        <img
          v-if="userData.picture"
          :src="getImageUrl(userData.picture as string)"
          alt="Preview"
          class="h-[15vw] w-[15vw] border object-cover sm:h-24 sm:w-24"
        />
        <PAvatar
          v-else
          label="B"
          shape="circle"
          class="h-[15vw] w-[15vw] flex-none md:h-24 md:w-24"
          style="background-color: #ece9fc; color: #2a1261"
        />

        <div class="flex w-full min-w-0 flex-col">
          <div class="flex w-full flex-col gap-[3.125vw] md:grid md:grid-cols-4 md:gap-5">
            <div
              v-for="(item, index) in items"
              :key="index"
              class="mb-0 flex flex-row gap-1 md:mb-5 md:flex-col md:gap-2"
            >
              <div class="flex w-1/2 min-w-[28.906vw] items-center justify-between md:w-full md:min-w-0">
                <p class="text-[2.188vw] text-neutral-400 md:min-w-[185px] md:text-sm">
                  {{ item.label }}
                </p>
                <button
                  v-if="item.key === 'email' && can('users_edit')"
                  type="button"
                  class="text-primary-500 hover:text-primary-600 inline-flex cursor-pointer items-center gap-1 text-[2vw] font-medium transition hover:underline md:text-xs"
                  @click="openChangeEmailModal"
                >
                  <IconEdit class="h-3.5 w-3.5" />
                  {{ $t('profile.personal_info.change_email') }}
                </button>
              </div>
              <p class="text-[2.188vw] font-semibold break-words md:text-sm">{{ item.value }}</p>
            </div>
          </div>

          <hr class="text-line-300 my-5 w-full" />

          <div class="flex w-full flex-col gap-[3.125vw] md:grid md:grid-cols-4 md:gap-5">
            <div
              v-for="(item, index) in address"
              :key="index"
              class="mb-0 flex flex-row gap-1 md:mb-5 md:flex-col md:gap-2"
            >
              <p class="w-1/2 min-w-[28.906vw] text-[2.188vw] text-neutral-400 md:min-w-[185px] md:text-sm">
                {{ item.label }}
              </p>
              <p class="text-[2.188vw] font-semibold break-words md:text-sm">{{ item.value }}</p>
            </div>
          </div>

          <hr class="text-line-300 my-5 w-full" />

          <div class="flex w-full flex-row gap-0 md:flex-col md:gap-5">
            <p class="w-1/2 min-w-[28.906vw] text-[2.188vw] text-neutral-400 md:min-w-[185px] md:text-sm">
              {{ $t('profile.personal_info.social_media') }}
            </p>

            <div class="flex flex-col gap-5 md:flex-row">
              <div v-for="(item, index) in socialMedia" :key="index" class="mb-0 flex gap-1 md:mb-5 md:gap-2">
                <img :src="`/svg/${item.icon}.svg`" class="h-[3.75vw] w-[3.75vw] md:h-6 md:w-6" />
                <p class="text-[2.188vw] break-all md:text-sm">{{ item.label }}</p>
              </div>
            </div>
          </div>

          <hr class="text-line-300 my-5 w-full" />

          <div class="flex flex-col gap-5">
            <div class="flex flex-col gap-[3.125vw] sm:flex-wrap md:gap-5">
              <p class="text-[2.188vw] text-neutral-400 md:text-sm">{{ $t('profile.personal_info.description') }}</p>
              <div class="mb-5 flex w-full min-w-0 gap-2">
                <p
                  class="overflow-wrap-anywhere w-full min-w-0 text-justify text-[2.188vw] break-words whitespace-pre-wrap md:text-sm"
                >
                  {{ userData.self_description || '-' }}
                </p>
              </div>
            </div>

            <div class="flex flex-col gap-[3.125vw] sm:flex-wrap md:gap-5">
              <p class="text-[2.188vw] text-neutral-400 md:text-sm">{{ $t('profile.personal_info.cv_title') }}</p>
              <div
                v-if="userData.cv"
                class="border-line-300 mb-5 flex w-full items-center justify-between gap-2 rounded-md border bg-neutral-50 p-[2.5vw] md:p-4"
              >
                <div class="flex min-w-0 items-center gap-2">
                  <img :src="`/svg/doc.svg`" class="h-[3.75vw] w-[3.75vw] flex-shrink-0 md:h-6 md:w-6" />
                  <p class="truncate text-[2.188vw] md:text-sm">CV-{{ userData.full_name }}</p>
                </div>
                <div class="flex">
                  <button
                    type="button"
                    class="text-primary-500 hover:text-primary-600 flex cursor-pointer items-center gap-1 p-1 transition"
                    :title="$t('profile.education.modal.delete')"
                    @click="deleteCV"
                  >
                    <IconClose class="h-[3.75vw] w-[3.75vw] flex-shrink-0 md:h-6 md:w-6" />
                  </button>
                  <button
                    type="button"
                    class="text-primary-500 hover:text-primary-600 flex cursor-pointer items-center gap-1 p-1 transition"
                    :title="$t('profile.personal_info.download_cv')"
                    @click="downloadCV"
                  >
                    <IconDownload class="h-[3.75vw] w-[3.75vw] flex-shrink-0 md:h-6 md:w-6" />
                  </button>
                </div>
              </div>
              <p v-else>{{ $t('profile.personal_info.no_cv') }}</p>
            </div>

            <div class="flex flex-col gap-[3.125vw] sm:flex-wrap md:gap-5">
              <p class="text-[2.188vw] text-neutral-400 md:text-sm">
                {{ $t('profile.personal_info.generated_cv_title') }}
              </p>
              <div
                v-if="userData.generated_cv"
                class="border-line-300 mb-5 flex w-full items-center justify-between gap-2 rounded-md border bg-neutral-50 p-[2.5vw] md:p-4"
              >
                <div class="flex min-w-0 items-center gap-2">
                  <img :src="`/svg/doc.svg`" class="h-[3.75vw] w-[3.75vw] flex-shrink-0 md:h-6 md:w-6" />
                  <p class="truncate text-[2.188vw] md:text-sm">Generated-CV-{{ userData.full_name }}</p>
                </div>
                <div class="flex">
                  <button
                    type="button"
                    class="text-primary-500 hover:text-primary-600 flex cursor-pointer items-center gap-1 p-1 transition"
                    :title="$t('profile.education.modal.delete')"
                    @click="deleteGeneratedCV"
                  >
                    <IconClose class="h-[3.75vw] w-[3.75vw] flex-shrink-0 md:h-6 md:w-6" />
                  </button>
                  <button
                    type="button"
                    class="text-primary-500 hover:text-primary-600 flex cursor-pointer items-center gap-1 p-1 transition"
                    :title="$t('profile.personal_info.download_cv')"
                    @click="downloadGeneratedCV"
                  >
                    <IconDownload class="h-[3.75vw] w-[3.75vw] flex-shrink-0 md:h-6 md:w-6" />
                  </button>
                </div>
              </div>
              <p v-else class="text-[2.188vw] md:text-sm">{{ $t('profile.personal_info.no_generated_cv') }}</p>
              <PButton
                :label="$t('profile.personal_info.generate_cv_button')"
                class="!bg-primary-500 h-[7.5vw] w-fit px-6 !text-[2vw] text-white sm:!text-[14px] md:h-12"
                @click="handleGenerateCV"
              />
            </div>
          </div>
        </div>
      </div>

      <PagesProfileFormEditProfile v-else ref="formRef" class="pt-5" :user-data="userData" />
    </template>
    <template #footer>
      <div v-if="!authLoading.getProfile" class="mt-4 flex items-center justify-between md:hidden">
        <template v-if="can('users_edit')">
          <PButton
            v-if="!editProfile"
            :label="$t('profile.personal_info.edit_button')"
            class="h-[7.5vw] w-full !text-[2vw] sm:!text-[14px] md:h-12"
            @click="handleEditProfile"
          >
            <template #icon>
              <IconEdit class="h-[4.167vw] w-[4.167vw] text-white sm:h-5 sm:w-5" />
            </template>
          </PButton>
          <div v-else class="flex w-full items-center justify-between gap-3">
            <PButton
              :label="$t('profile.personal_info.cancel')"
              :loading="profileLoading.save"
              class="text-primary-500 border-primary-500 h-[7.5vw] w-full border bg-white md:h-12"
              @click="handleEditProfile"
            />
            <PButton
              :loading="profileLoading.save"
              :label="profileLoading.save ? $t('profile.personal_info.saving') : $t('profile.personal_info.save')"
              class="h-[7.5vw] w-full md:h-12"
              @click="handleSave"
            />
          </div>
        </template>
      </div>
    </template>
  </PCard>

  <PDialog
    v-model:visible="generatedCvStore.showModal"
    modal
    :header="$t('profile.generate_cv_form.title')"
    :close-on-escape="false"
    class="w-full max-w-[900px]"
    pt:title:class="font-bold sm:text-2xl text-xl break-words"
    pt:mask:class="px-4 max-md:!p-0"
    :pt="{
      root: {
        class:
          'max-md:!w-screen max-md:!h-screen max-md:!max-h-full max-md:!fixed max-md:!inset-0 max-md:!transform-none max-md:!m-0 max-md:!rounded-none flex flex-col',
      },
      mask: {
        class: 'max-md:!p-0',
      },
      content: {
        class: 'max-md:!flex-grow !overflow-y-auto',
      },
    }"
  >
    <template #closebutton="{ closeCallback }">
      <IconClose
        class="h-5 w-5 cursor-pointer rounded-full border border-gray-300 p-1 transition-colors hover:bg-gray-100 sm:h-10 sm:w-10"
        @click="handleCloseClick(closeCallback)"
      />
    </template>

    <GenerateCVForm
      v-if="userData?.id"
      ref="generateCVFormRef"
      v-model:visible="generatedCvStore.showModal"
      :profile-id="userData.id"
      :profile-data="userData"
      @saved="
        () => {
          /* Optional: refresh data or show success */
        }
      "
    />
  </PDialog>

  <!-- Change Email Dialog -->
  <PDialog
    v-model:visible="showChangeEmailModal"
    modal
    :header="$t('profile.personal_info.change_email_title')"
    :close-on-escape="false"
    class="w-full max-w-[500px]"
    pt:title:class="font-bold text-lg md:text-xl text-neutral-800"
    pt:mask:class="px-4"
  >
    <div class="flex flex-col gap-4 pt-2">
      <div v-if="changeEmailSuccess" class="flex flex-col gap-4">
        <div class="rounded-lg border border-green-200 bg-green-50 p-4 text-sm text-green-800">
          <p class="mb-1 font-semibold">
            <i class="pi pi-check-circle mr-1"></i>
            {{ $t('profile.personal_info.change_email_title') }}
          </p>
          <p>
            {{ $t('profile.personal_info.email_confirmation_sent', { email: lastSubmittedEmail }) }}
          </p>
        </div>
        <div class="flex justify-end pt-2">
          <PButton :label="$t('profile.personal_info.cancel')" class="h-10 min-w-24" @click="closeChangeEmailModal" />
        </div>
      </div>

      <form v-else class="flex flex-col gap-4" @submit.prevent="handleSendChangeEmail">
        <p class="text-sm text-neutral-600">
          {{ $t('profile.personal_info.change_email_desc') }}
        </p>

        <div class="flex flex-col gap-1.5">
          <label class="text-xs font-medium text-neutral-500">
            {{ $t('profile.personal_info.email') }}
          </label>
          <PInputText
            :value="userData.email || '-'"
            disabled
            class="cursor-not-allowed !bg-neutral-100 text-sm !text-neutral-500"
          />
        </div>

        <div class="flex flex-col gap-1.5">
          <label class="text-xs font-medium text-neutral-700">
            {{ $t('profile.personal_info.new_email') }} <span class="text-red-500">*</span>
          </label>
          <PInputText
            v-model="newEmailInput"
            type="email"
            required
            :placeholder="$t('profile.personal_info.new_email_placeholder')"
            class="text-sm"
            :disabled="changeEmailLoading"
            fluid
          />
          <PMessage v-if="changeEmailError" severity="error" size="small" variant="simple">
            {{ changeEmailError }}
          </PMessage>
        </div>

        <div class="flex items-center justify-end gap-3 pt-3">
          <PButton
            type="button"
            :label="$t('profile.personal_info.cancel')"
            class="text-primary-500 border-primary-500 h-10 min-w-24 border bg-white"
            :disabled="changeEmailLoading"
            @click="closeChangeEmailModal"
          />
          <PButton
            type="submit"
            :label="
              changeEmailLoading ? $t('profile.personal_info.saving') : $t('profile.personal_info.send_confirmation')
            "
            :loading="changeEmailLoading"
            class="h-10 min-w-32"
          />
        </div>
      </form>
    </div>
  </PDialog>
</template>
