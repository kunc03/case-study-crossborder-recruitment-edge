<script setup lang="ts">
import { ref, onMounted, watch, reactive, computed } from 'vue';
import { storeToRefs } from 'pinia';
import { useAuthStore } from '~/stores/auth';
import type { ProfileForm } from '~/types/profile';
import { getImageUrl, useSupabase } from '~/composables/useSupabase';
import { usePermission } from '~/composables/usePermission';
import DocumentUploadSpace from '~/components/global/DocumentUploadSpace.vue';

const props = defineProps<{
  submitting?: boolean;
}>();

const { t } = useI18n();

const emit = defineEmits<{
  submit: [data: FormData];
}>();

// CV Option: 'upload' | 'generate'
const cvOption = ref<'upload' | 'generate'>('upload');

// Sub-option when generate is selected: 'existing' | 'new'
const generateSubOption = ref<'existing' | 'new'>('existing');

const authStore = useAuthStore();
const generatedCvStore = useGeneratedCvStore();
const { user } = storeToRefs(authStore);
const supabase = useSupabase();
const { can } = usePermission();
const toast = useToast(); // Initialize toast for notifications

const existingCvUrl = ref<string | null>(null);
const existingGeneratedCvUrl = ref<string | null>(null);
const useExistingCv = ref(false);
const generatedCvReady = ref(false);

// Show generate CV modal
const showGenerateCvModal = ref(false);

const checkExistingCv = (userData: unknown) => {
  const data = userData as Record<string, unknown> | null;
  if (data?.cv) {
    existingCvUrl.value = data.cv as string;
    if (!cvFile.value) {
      useExistingCv.value = true;
      cvOption.value = 'upload';
    }
  }
  if (data?.generated_cv) {
    existingGeneratedCvUrl.value = data.generated_cv as string;
  }
};

const existingVisaUrl = ref<string | null>(null);
const useExistingVisa = ref(false);
const visaStatus = ref<string | null>(null);

const checkExistingVisa = (userData: unknown) => {
  const data = userData as Record<string, unknown> | null;
  if (data?.visa_file) {
    existingVisaUrl.value = data.visa_file as string;
    if (!visaFile.value) {
      useExistingVisa.value = true;
    }
  }
  if (data?.visa_expiry_date && !visaExpiryDate.value) {
    visaExpiryDate.value = data.visa_expiry_date as string;
  }
};

const computedVisaStatus = computed(() => {
  if (!visaExpiryDate.value) return 'Valid';
  const now = new Date();
  now.setHours(0, 0, 0, 0); // normalize to start of day
  const expiry = new Date(visaExpiryDate.value);
  const diffTime = expiry.getTime() - now.getTime();
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

  if (diffDays <= 0) return 'Expired';
  if (diffDays <= 30) return 'Expiring Soon';
  return 'Valid';
});

onMounted(() => {
  checkExistingCv(user.value);
  checkExistingVisa(user.value);
});

watch(
  user,
  (newUser) => {
    checkExistingCv(newUser);
    checkExistingVisa(newUser);
  },
  { deep: true },
);

const getExistingCvName = (url: string) => {
  if (!url) return t('apply_job.form.existing_cv');
  const parts = url.split('/');
  return parts[parts.length - 1];
};

const hasExistingGeneratedCv = computed(() => !!existingGeneratedCvUrl.value);

// File refs
const cvFile = ref<File | null>(null);
const diplomaFile = ref<File | null>(null);
const languageFile = ref<File | null>(null);
const sswFile = ref<File | null>(null);
const visaFile = ref<File | null>(null);

// Visa Expiry Date
const visaExpiryDate = ref<string>('');

// File input refs
const cvInputRef = ref<HTMLInputElement | null>(null);
const diplomaInputRef = ref<HTMLInputElement | null>(null);
const languageInputRef = ref<HTMLInputElement | null>(null);
const sswInputRef = ref<HTMLInputElement | null>(null);
const visaInputRef = ref<HTMLInputElement | null>(null);

// Error state
const errors = reactive({
  cv: '',
  diploma: '',
  language: '',
  ssw: '',
  visa: '',
  visaExpiryDate: '',
});

const triggerFileInput = (inputRef: HTMLInputElement | null) => {
  inputRef?.click();
};

const handleCvFileChange = (event: Event) => {
  const target = event.target as HTMLInputElement;
  if (target.files && target.files.length > 0) {
    cvFile.value = target.files[0];
    useExistingCv.value = false;
    errors.cv = '';
  }
};

const handleDiplomaFileChange = (event: Event) => {
  const target = event.target as HTMLInputElement;
  if (target.files && target.files.length > 0) {
    diplomaFile.value = target.files[0];
    errors.diploma = '';
  }
};

const handleLanguageFileChange = (event: Event) => {
  const target = event.target as HTMLInputElement;
  if (target.files && target.files.length > 0) {
    languageFile.value = target.files[0];
    errors.language = '';
  }
};

const handleSswFileChange = (event: Event) => {
  const target = event.target as HTMLInputElement;
  if (target.files && target.files.length > 0) {
    sswFile.value = target.files[0];
    errors.ssw = '';
  }
};

const handleVisaFileChange = (event: Event) => {
  const target = event.target as HTMLInputElement;
  if (target.files && target.files.length > 0) {
    visaFile.value = target.files[0];
    useExistingVisa.value = false;
    errors.visa = '';
  }
};

// Remove file functions
const removeCvFile = () => {
  cvFile.value = null;
  useExistingCv.value = false;
  if (cvInputRef.value) {
    cvInputRef.value.value = '';
  }
};

const removeDiplomaFile = () => {
  diplomaFile.value = null;
  if (diplomaInputRef.value) {
    diplomaInputRef.value.value = '';
  }
};

const removeLanguageFile = () => {
  languageFile.value = null;
  if (languageInputRef.value) {
    languageInputRef.value.value = '';
  }
};

const removeSswFile = () => {
  sswFile.value = null;
  if (sswInputRef.value) {
    sswInputRef.value.value = '';
  }
};

const removeVisaFile = () => {
  visaFile.value = null;
  useExistingVisa.value = false;
  visaExpiryDate.value = '';
  if (visaInputRef.value) {
    visaInputRef.value.value = '';
  }
};

const getFileName = (file: File | null) => {
  return file ? file.name : t('apply_job.form.click_to_upload');
};

const getCvDisplayName = () => {
  if (cvFile.value) return cvFile.value.name;
  if (useExistingCv.value && existingCvUrl.value) {
    return getExistingCvName(existingCvUrl.value);
  }
  return t('apply_job.form.click_to_upload');
};

const getVisaDisplayName = () => {
  if (visaFile.value) return visaFile.value.name;
  if (useExistingVisa.value && existingVisaUrl.value) {
    return getExistingCvName(existingVisaUrl.value);
  }
  return t('apply_job.form.click_to_upload');
};

// Handle generated CV saved
const onGeneratedCvSaved = () => {
  // Refresh user profile to get updated generated_cv path
  authStore.getProfile();
  generatedCvReady.value = true;
  showGenerateCvModal.value = false;
  generateSubOption.value = 'existing';
};

// View generated CV in new tab safely without exposing raw storage JSON error
const viewGeneratedCv = async () => {
  if (!existingGeneratedCvUrl.value) return;
  try {
    // Generate temporary signed URL with 60s expiration
    const signedUrl = await getSignedFileUrl(existingGeneratedCvUrl.value, 60);
    if (!signedUrl) throw new Error('Signed URL generation failed');

    const response = await fetch(signedUrl); // Fetch document with authorization token
    if (!response.ok) {
      throw new Error(`Failed to fetch CV: ${response.statusText}`);
    }

    const blob = await response.blob();
    const blobUrl = window.URL.createObjectURL(blob);
    window.open(blobUrl, '_blank'); // Open validated Blob in browser tab
  } catch (error) {
    console.error('Error previewing generated CV:', error);
    // Display user-friendly localized toast instead of opening raw Supabase error JSON
    toast.add({
      severity: 'error',
      summary: 'Error',
      detail: t('profile.personal_info.file_access_error'),
      life: 3000,
    });
  }
};

// Download generated CV safely
const downloadGeneratedCv = async () => {
  if (!existingGeneratedCvUrl.value) return;
  try {
    const signedUrl = await getSignedFileUrl(existingGeneratedCvUrl.value, 60);
    if (!signedUrl) throw new Error('Signed URL generation failed');

    const response = await fetch(signedUrl);
    if (!response.ok) {
      throw new Error(`Failed to fetch CV file: ${response.statusText}`);
    }

    const blob = await response.blob();
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = getExistingCvName(existingGeneratedCvUrl.value);
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.URL.revokeObjectURL(url);
  } catch (error) {
    console.error('Error downloading generated CV:', error);
    // Display user-friendly localized toast instead of raw JSON error
    toast.add({
      severity: 'error',
      summary: 'Error',
      detail: t('profile.personal_info.file_access_error'),
      life: 3000,
    });
  }
};

// When user switches to generate option, auto-select existing if available
watch(cvOption, (val) => {
  if (val === 'generate') {
    generateSubOption.value = hasExistingGeneratedCv.value ? 'existing' : 'new';
    errors.cv = '';
  }
});

const profileData = computed(() => user.value as ProfileForm | undefined);

const handleSubmit = () => {
  if (props.submitting) return;

  const formData = new FormData();
  let isValid = true;

  // Reset errors
  errors.cv = '';
  errors.diploma = '';
  errors.language = '';
  errors.ssw = '';
  errors.visa = '';
  errors.visaExpiryDate = '';

  // Attach CV
  if (cvFile.value) {
    formData.append('cv', cvFile.value);
    formData.append('cvOption', 'upload');
  } else if (existingGeneratedCvUrl.value) {
    formData.append('cvOption', 'existing');
    formData.append('generatedCvPath', existingGeneratedCvUrl.value);
  } else if (existingCvUrl.value) {
    formData.append('cvOption', 'existing');
  } else {
    isValid = false;
    errors.cv = t('apply_job.form.cv_required');
  }

  if (!isValid) return;

  emit('submit', formData);
};
</script>

<template>
  <div class="space-y-8">
    <!-- Curriculum Vitae (Auto-attached / Generate / Upload) -->
    <div class="space-y-4">
      <div class="flex items-center justify-between">
        <h3 class="flex items-center gap-2 text-base font-bold text-gray-900 sm:text-lg">
          <svg class="h-5 w-5 text-emerald-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="2"
              d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
            />
          </svg>
          {{ t('apply_job.form.cv_title') }} <span class="text-red-500">*</span>
        </h3>
        <span
          v-if="hasExistingGeneratedCv || cvFile || useExistingCv"
          class="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700"
        >
          {{ t('apply_job.form.auto_attached') }}
        </span>
      </div>

      <!-- Attached CV Preview Card (Otomatis terlampir dari profile / CV generator) -->
      <div
        v-if="hasExistingGeneratedCv || useExistingCv || cvFile"
        class="flex flex-col justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50/50 p-4 sm:flex-row sm:items-center"
      >
        <div class="flex items-center gap-3">
          <div class="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-emerald-100 text-emerald-700">
            <svg class="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2"
                d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
              />
            </svg>
          </div>
          <div>
            <p class="text-xs font-semibold text-gray-500">{{ t('apply_job.form.attached_title') }}</p>
            <p class="line-clamp-1 text-sm font-bold text-gray-900">
              {{ cvFile ? cvFile.name : getExistingCvName(existingGeneratedCvUrl || existingCvUrl || '') }}
            </p>
          </div>
        </div>

        <div class="flex items-center gap-2">
          <button
            v-if="existingGeneratedCvUrl"
            type="button"
            class="rounded-lg border border-emerald-300 bg-white px-3 py-1.5 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-50"
            @click.prevent="viewGeneratedCv"
          >
            {{ t('apply_job.form.view_cv') }}
          </button>
          <button
            type="button"
            class="rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-xs font-semibold text-gray-600 transition hover:bg-gray-50"
            @click="showGenerateCvModal = true"
          >
            {{ t('apply_job.form.update_cv') }}
          </button>
        </div>
      </div>

      <!-- Jika Belum Ada CV Terlampir, Tampilkan Opsi Generate / Upload -->
      <div v-else class="space-y-3">
        <div
          class="flex items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-800"
        >
          <span>{{ t('apply_job.form.no_cv_warning') }}</span>
          <button
            type="button"
            class="shrink-0 rounded-lg bg-amber-600 px-3 py-1.5 font-bold text-white hover:bg-amber-700"
            @click="showGenerateCvModal = true"
          >
            {{ t('apply_job.form.generate_now') }}
          </button>
        </div>
      </div>

      <p v-if="errors.cv" class="mt-1 text-xs text-red-500">{{ errors.cv }}</p>
    </div>

    <!-- Space Upload Dokumen (Tahap 1: Sertifikat Bahasa Jepang & Sertifikat Keahlian yang Dimiliki) -->
    <DocumentUploadSpace step-context="initial_apply" />

    <!-- Submit Button -->
    <div v-if="can('job_application_add') || can('job_application_edit')" class="flex justify-center pt-4">
      <button
        type="button"
        class="flex items-center gap-2 rounded-xl px-12 py-3 text-sm font-semibold transition-colors"
        :class="
          submitting
            ? 'cursor-not-allowed bg-gray-400 text-white'
            : 'bg-primary-600 hover:bg-primary-700 cursor-pointer text-white'
        "
        :disabled="submitting"
        @click="handleSubmit"
      >
        <svg v-if="submitting" class="h-4 w-4 animate-spin" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <circle class="opacity-25" cx="12" cy="12" r="10" stroke-width="4" />
          <path
            class="opacity-75"
            fill="currentColor"
            d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
          />
        </svg>
        {{ submitting ? t('apply_job.form.submitting') : t('apply_job.form.submit') }}
      </button>
    </div>
  </div>

  <!-- Generate CV Modal -->
  <PDialog
    v-model:visible="showGenerateCvModal"
    modal
    :header="$t('profile.generate_cv_form.title')"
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
    <PagesProfileFormGenerateCVForm
      v-if="user?.id"
      v-model:visible="showGenerateCvModal"
      :profile-id="user.id"
      :profile-data="profileData"
      @saved="onGeneratedCvSaved"
    />
  </PDialog>
</template>
