<script setup lang="ts">
import { ref, reactive, watch, onMounted, nextTick, computed } from 'vue';
import { useGeneratedCvStore } from '~/stores/generatedCv';
import type { GeneratedCv } from '~/types/generatedCv';
import type { ProfileForm } from '~/types/profile';
import { calculateAge } from '~/utils/util';
import { getImageUrl, useSupabase } from '~/composables/useSupabase';
import { useToast } from 'primevue/usetoast';
import { useGenerateCvPdf } from '~/composables/useGenerateCvPdf';
import CvPdfTemplate from './CvPdfTemplate.vue';
import { CountryService } from '~/services/country';

const props = defineProps<{
  profileId: string;
  profileData?: ProfileForm;
  visible?: boolean;
}>();

const emit = defineEmits(['update:visible', 'saved']);

const store = useGeneratedCvStore();
const { t } = useI18n();

const handleCloseButton = (): boolean => {
  submitted.value = true;
  if (!validateForm()) {
    showModalConfirm.value = true;
  }
  return validateForm();
};

defineExpose({
  handleCloseButton,
});

const initialFormState = (): GeneratedCv => ({
  profiles_id: props.profileId,
  name: '',
  name_furigana: '',
  gender: 'male',
  citizenship: '',
  address: '',
  nick_name: '',
  age: null,
  height: null,
  weight: null,
  religion: '',
  birth_date: null,
  birth_place: '',
  blood_type: '',
  married_status: '',
  japanese_certification: '',
  japanese_score: '',
  ssw_certificate: '',
  ssw_level: '',
  sim: '',
  coe_application_history: '',
  japan_entry_exit_count: 0,
  latest_japan_entry_date: null,
  latest_japan_exit_date: null,
  self_appeal: '',
  photo: null,
  work_experiences: [],
  family_members: [
    {
      name: '',
      relationship: '',
      age: null,
      job: '',
    },
  ],
  education_histories: [
    {
      school_name: '',
      school_type: '',
      education_level: '',
      major: '',
      ownership: '',
      start_periode: null,
      end_periode: null,
    },
  ],
});

const form = reactive<GeneratedCv>(initialFormState());

const genderOptions = [
  { label: '男', value: '男' },
  { label: '女', value: '女' },
];

const bloodTypeOptions = [
  { label: 'A', value: 'A' },
  { label: 'B', value: 'B' },
  { label: 'AB', value: 'AB' },
  { label: 'O', value: 'O' },
];

const religionOptions = [
  { label: 'イスラム教', value: 'イスラム教' },
  { label: 'キリスト教', value: 'キリスト教' },
  { label: '仏教', value: '仏教' },
  { label: 'ヒンドゥー教', value: 'ヒンドゥー教' },
  { label: 'カトリック教', value: 'カトリック教' },
  { label: 'プロテスタント', value: 'プロテスタント' },
];

const marriedStatusOptions = [
  { label: '独身', value: '独身' },
  { label: '既婚', value: '既婚' },
  { label: '離婚', value: '離婚' },
  { label: '死別', value: '死別' },
];

const educationLevelOptions = [
  { label: '小学', value: '小学' },
  { label: '中学', value: '中学' },
  { label: '高校', value: '高校' },
  { label: '高等専門学校', value: '高等専門学校' },
  { label: '短大学', value: '短大学' },
  { label: '大学', value: '大学' },
];

const ownershipOptions = [
  { label: '国立', value: '国立' },
  { label: '公立', value: '公立' },
  { label: '私立', value: '私立' },
];

const schoolTypeOptions = [
  { label: '名門校', value: '名門校' },
  { label: '進学校', value: '進学校' },
  { label: '一般校', value: '一般校' },
];

const japaneseCertificationOptions = [
  { label: '無', value: '無' },
  { label: 'Jft Basic A2', value: 'Jft Basic A2' },
  { label: 'JLPT N4', value: 'JLPT N4' },
  { label: 'JLPT N3', value: 'JLPT N3' },
  { label: 'JLPT N2', value: 'JLPT N2' },
];

const sswCertificateOptions = [
  { label: '無', value: '無' },
  { label: '介護', value: '介護' },
  { label: '飲食料品製造業', value: '飲食料品製造業' },
  { label: '外食業', value: '外食業' },
  { label: 'ビルクリーニング', value: 'ビルクリーニング' },
  { label: '農業', value: '農業' },
  { label: '漁業', value: '漁業' },
  { label: '養殖業', value: '養殖業' },
  { label: '宿泊業', value: '宿泊業' },
  { label: '自動車整備', value: '自動車整備' },
  { label: '航空業', value: '航空業' },
  { label: '建設業', value: '建設業' },
  { label: '産業機械製造業', value: '産業機械製造業' },
  { label: '電気・電子情報関連産業', value: '電気・電子情報関連産業' },
  { label: '造船・舶用工業', value: '造船・舶用工業' },
];

const simOptions = [
  { label: '無', value: '無' },
  { label: 'SIM A', value: 'SIM A' },
  { label: 'SIM C', value: 'SIM C' },
];

const statusOptions = [
  { label: '無', value: '無' },
  { label: '有', value: '有' },
];

const coeHistoryOptions = [
  { label: '有', value: '有' },
  { label: '無', value: '無' },
];

const countries = ref<string[]>([]);

const filteredCountries = ref<string[]>([]);

const searchCountries = (event: { query: string }) => {
  const query = event.query.toLowerCase();
  filteredCountries.value = countries.value.filter((c) => c.toLowerCase().includes(query));
};

const addWorkExperience = () => {
  form.work_experiences.push({
    company_name: '',
    description: '',
    start_periode: null,
    end_periode: null,
  });
};

const removeWorkExperience = (index: number) => {
  form.work_experiences.splice(index, 1);
};

const addEducation = () => {
  form.education_histories.push({
    school_name: '',
    school_type: '',
    education_level: '',
    major: '',
    ownership: '',
    start_periode: null,
    end_periode: null,
  });
};

const removeEducation = (index: number) => {
  form.education_histories.splice(index, 1);
};

const addFamilyMember = () => {
  form.family_members.push({
    name: '',
    relationship: '',
    age: null,
    job: '',
  });
};

const removeFamilyMember = (index: number) => {
  form.family_members.splice(index, 1);
};

const fileupload = ref();
const previewUrl = ref<string | null>(null);

const onFileSelect = (event: { files?: File[] }) => {
  const file = event.files?.[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = () => {
    previewUrl.value = reader.result as string;
  };
  reader.readAsDataURL(file);

  form.photo = file;
};

const toast = useToast();

const errors = reactive<Record<string, string>>({});
const submitted = ref(false);
const loadingData = ref(false);
const showModalConfirm = ref(false);

const requiredFields: (keyof GeneratedCv)[] = [
  'name',
  'name_furigana',
  'gender',
  'citizenship',
  'address',
  'nick_name',
  'birth_date',
  'birth_place',
  'blood_type',
  'height',
  'weight',
  'religion',
  'married_status',
  'japanese_certification',
  'japanese_score',
  'ssw_certificate',
  'ssw_level',
  'sim',
  'coe_application_history',
  'japan_entry_exit_count',
  'latest_japan_entry_date',
  'latest_japan_exit_date',
  'self_appeal',
];

const japaneseRequiredFields: (keyof GeneratedCv)[] = ['name_furigana', 'self_appeal'];

const isFieldEmpty = (value: unknown): boolean => {
  if (value === null || value === undefined) return true;
  if (typeof value === 'string' && value.trim() === '') return true;
  return false;
};

const isJapaneseText = (text: string): boolean => {
  if (!text || text.trim() === '') return true;
  // 1. Prohibit Latin alphabet (half-width a-z, A-Z and full-width ａ-ｚ, Ａ-Ｚ)
  if (/[a-zA-Z\uFF21-\uFF3A\uFF41-\uFF5A]/.test(text)) {
    return false;
  }
  // 2. Must contain at least one Japanese character (Hiragana, Katakana, or Kanji)
  const hasJapaneseChar = /[\u3040-\u309F\u30A0-\u30FF\u4E00-\u9FFF\u3400-\u4DBF\uFF65-\uFF9F]/.test(text);
  if (!hasJapaneseChar) {
    return false;
  }
  // 3. Allowed characters: Japanese characters, punctuation, numbers, spaces, common symbols
  const allowedJapaneseRegex =
    /^[\u3040-\u309F\u30A0-\u30FF\u4E00-\u9FFF\u3400-\u4DBF\uFF65-\uFF9F\u3000-\u303F\uFF01-\uFF20\uFF3B-\uFF40\uFF5B-\uFFEF0-9\s\-–—〜~・、。/／()（）+＋&＆%％.,・]*$/;
  return allowedJapaneseRegex.test(text);
};

const validateForm = (): boolean => {
  let valid = true;

  // Clear previous errors
  for (const key in errors) {
    errors[key] = '';
  }

  // Validate main fields
  for (const field of requiredFields) {
    // Conditional validation for Japan Entry/Exit dates
    if (
      (field === 'latest_japan_entry_date' || field === 'latest_japan_exit_date') &&
      (!form.japan_entry_exit_count || form.japan_entry_exit_count <= 0)
    ) {
      errors[field] = '';
      continue;
    }

    const empty = isFieldEmpty(form[field]);
    if (empty) {
      errors[field] = 'required';
      valid = false;
    } else if (japaneseRequiredFields.includes(field)) {
      if (!isJapaneseText(String(form[field]))) {
        errors[field] = 'japanese';
        valid = false;
      } else {
        errors[field] = '';
      }
    } else {
      errors[field] = '';
    }
  }

  // Validate photo
  if (!form.photo) {
    errors['photo'] = 'required';
    valid = false;
  } else {
    errors['photo'] = '';
  }

  // Validate education histories
  form.education_histories.forEach((edu, i) => {
    const eduFields = [
      'school_name',
      'school_type',
      'education_level',
      'major',
      'ownership',
      'start_periode',
      'end_periode',
    ];
    eduFields.forEach((f) => {
      const key = `edu_${i}_${f}`;

      // Skip major validation for Elementary (小学) and Junior High (中学)
      if (f === 'major' && (edu.education_level === '小学' || edu.education_level === '中学')) {
        errors[key] = '';
        return;
      }

      const val = (edu as Record<string, unknown>)[f];
      const empty = isFieldEmpty(val);
      if (empty) {
        errors[key] = 'required';
        valid = false;
      } else {
        errors[key] = '';
      }
    });
  });

  // Validate work experiences
  form.work_experiences.forEach((work, i) => {
    const workFields = ['company_name', 'description', 'start_periode', 'end_periode'];
    workFields.forEach((f) => {
      const key = `work_${i}_${f}`;
      const val = (work as Record<string, unknown>)[f];
      const empty = isFieldEmpty(val);
      if (empty) {
        errors[key] = 'required';
        valid = false;
      } else if (f === 'description') {
        if (!isJapaneseText(String(val))) {
          errors[key] = 'japanese';
          valid = false;
        } else {
          errors[key] = '';
        }
      } else {
        errors[key] = '';
      }
    });
  });

  // Validate family members
  form.family_members.forEach((fam, i) => {
    const famFields = ['name', 'relationship', 'age', 'job'];
    famFields.forEach((f) => {
      const key = `fam_${i}_${f}`;
      const val = (fam as Record<string, unknown>)[f];
      const empty = isFieldEmpty(val);
      if (empty) {
        errors[key] = 'required';
        valid = false;
      } else if (f === 'relationship' || f === 'job') {
        if (!isJapaneseText(String(val))) {
          errors[key] = 'japanese';
          valid = false;
        } else {
          errors[key] = '';
        }
      } else {
        errors[key] = '';
      }
    });
  });

  return valid;
};

const { generatePdf, getPdfBlob } = useGenerateCvPdf();
const showPdfPreview = ref(false);
const pdfGenerating = ref(false);
const isSavingDraft = ref(false);
const supabase = useSupabase();

const saveAndDownload = async () => {
  pdfGenerating.value = true;
  try {
    await nextTick();
    await new Promise((resolve) => setTimeout(resolve, 800)); // Wait for rendering in hidden container

    const fileName = `CV_${form.name || '履歴書'}`;
    const blob = await getPdfBlob('cv-pdf-content-hidden', fileName);

    if (blob) {
      // 1. Delete old CV file from storage if exists
      const { data: profileData } = await supabase
        .from('profiles')
        .select('generated_cv')
        .eq('id', props.profileId)
        .single();

      const oldCvPath = (profileData as Record<string, string> | null)?.generated_cv;
      if (oldCvPath) {
        await supabase.storage.from('Uploads').remove([oldCvPath]);
      }

      // 2. Upload new CV to Storage
      // Sanitize filename for storage path to avoid issues with non-ASCII characters
      const timestamp = Date.now();
      const safeFileName = `cv_${props.profileId}_${timestamp}.pdf`;
      const filePath = `generated-cv/cv/${props.profileId}/${safeFileName}`;

      const { error: uploadError } = await supabase.storage.from('Uploads').upload(filePath, blob, {
        contentType: 'application/pdf',
        upsert: true,
      });

      if (uploadError) throw uploadError;

      // 3. Update Profile Table
      const { error: updateError } = await supabase
        .from('profiles')
        .update({ generated_cv: filePath } as never)
        .eq('id', props.profileId);

      if (updateError) throw updateError;

      // 4. Download locally
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${fileName}.pdf`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);

      toast.add({
        severity: 'success',
        summary: 'Success',
        detail: 'CV generated, uploaded, and downloaded successfully',
        life: 3000,
      });

      emit('update:visible', false);
      setTimeout(() => {
        window.location.reload();
      }, 1000);
    }
  } catch (err: unknown) {
    console.error('PDF Process Error:', err);
    const message = err instanceof Error ? err.message : '';
    toast.add({
      severity: 'error',
      summary: 'Error',
      detail: 'Failed to process PDF: ' + message,
      life: 5000,
    });
  } finally {
    pdfGenerating.value = false;
  }
};

const scrollToFirstError = () => {
  nextTick(() => {
    const errorEl = document.querySelector('.photo-error, .p-invalid, .text-red-500');
    if (errorEl) {
      errorEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
      const inputEl =
        errorEl.querySelector('input, textarea') ||
        (errorEl.tagName === 'INPUT' || errorEl.tagName === 'TEXTAREA' ? errorEl : null);
      if (inputEl && typeof (inputEl as HTMLElement).focus === 'function') {
        (inputEl as HTMLElement).focus();
      }
    }
  });
};

const handleSubmit = async () => {
  submitted.value = true;

  if (!validateForm()) {
    scrollToFirstError();
    toast.add({
      severity: 'error',
      summary: t('profile.generate_cv_form.validation.error_title'),
      detail: t('profile.generate_cv_form.validation.error_message'),
      life: 5000,
    });
    return;
  }

  try {
    await store.createOrUpdateGeneratedCv(form);
    emit('saved');
    // Start direct save and download process
    await saveAndDownload();
  } catch (err: unknown) {
    console.error('Error saving CV:', err);
    const message = err instanceof Error ? err.message : 'Failed to save CV. Please try again.';
    toast.add({
      severity: 'error',
      summary: 'Error',
      detail: message,
      life: 5000,
    });
  }
};

const handleSaveDraft = async () => {
  isSavingDraft.value = true;
  try {
    await store.createOrUpdateGeneratedCv(form);
    toast.add({
      severity: 'success',
      summary: t('profile.generate_cv_form.validation.draft_success_title'),
      detail: t('profile.generate_cv_form.validation.draft_success_message'),
      life: 3000,
    });
    emit('saved');
    emit('update:visible', false);
    setTimeout(() => {
      window.location.reload();
    }, 1000);
  } catch (err: unknown) {
    console.error('Error saving CV draft:', err);
    const message = err instanceof Error ? err.message : 'Failed to save draft.';
    toast.add({
      severity: 'error',
      summary: 'Error',
      detail: message,
      life: 5000,
    });
  } finally {
    isSavingDraft.value = false;
  }
};

const downloadPdf = async () => {
  pdfGenerating.value = true;
  try {
    await nextTick();
    await new Promise((resolve) => setTimeout(resolve, 500)); // Wait for rendering
    await generatePdf('cv-pdf-content', `CV_${form.name || '履歴書'}`);
    toast.add({
      severity: 'success',
      summary: 'PDF Generated',
      detail: 'CV has been downloaded as PDF.',
      life: 3000,
    });
  } catch (err) {
    console.error('PDF generation error:', err);
    toast.add({
      severity: 'error',
      summary: 'Error',
      detail: 'Failed to generate PDF. Please try again.',
      life: 5000,
    });
  } finally {
    pdfGenerating.value = false;
  }
};

watch(
  () => form.birth_date,
  (newDate) => {
    if (newDate) {
      const dateStr = newDate instanceof Date ? newDate.toISOString() : String(newDate);
      form.age = calculateAge(dateStr);
    } else {
      form.age = null;
    }
  },
);

watch(
  () => form.japan_entry_exit_count,
  (newCount) => {
    if (!newCount || newCount <= 0) {
      form.latest_japan_entry_date = null;
      form.latest_japan_exit_date = null;
    }
  },
);

watch(
  () => form.japanese_certification,
  (certification, oldCertification) => {
    if (certification === '無') {
      form.japanese_score = '-'; // Set placeholder when no certification
    } else if (oldCertification === '無' || form.japanese_score === '-') {
      form.japanese_score = ''; // Reset only if transitioning from '無'
    }
  },
);

watch(
  form,
  () => {
    if (submitted.value) {
      validateForm();
    }
  },
  { deep: true },
);

onMounted(async () => {
  loadingData.value = true;
  try {
    // Fetch countries
    countries.value = await CountryService.getCountries();

    const latest = await store.getLatestGeneratedCv(props.profileId);
    if (latest) {
      Object.assign(form, latest);

      // Convert date strings to Date objects for PDatePicker
      if (form.birth_date) form.birth_date = new Date(form.birth_date);
      if (form.latest_japan_entry_date) form.latest_japan_entry_date = new Date(form.latest_japan_entry_date);
      if (form.latest_japan_exit_date) form.latest_japan_exit_date = new Date(form.latest_japan_exit_date);

      if (form.education_histories) {
        form.education_histories.forEach((edu) => {
          if (edu.start_periode) edu.start_periode = new Date(edu.start_periode);
          if (edu.end_periode) edu.end_periode = new Date(edu.end_periode);
        });
      }

      if (form.work_experiences) {
        form.work_experiences.forEach((work) => {
          if (work.start_periode) work.start_periode = new Date(work.start_periode);
          if (work.end_periode) work.end_periode = new Date(work.end_periode);
        });
      }

      // Ensure at least 1 form for education and family members
      if (!form.education_histories || form.education_histories.length === 0) {
        addEducation();
      }
      if (!form.family_members || form.family_members.length === 0) {
        addFamilyMember();
      }
    } else if (props.profileData) {
      if (props.profileData.full_name) form.name = props.profileData.full_name;
      if (props.profileData.birth_date) form.birth_date = props.profileData.birth_date;
    }

    if (form.photo && typeof form.photo === 'string') {
      previewUrl.value = form.photo;
    }
  } finally {
    loadingData.value = false;
  }
});
</script>

<template>
  <div v-if="loadingData" class="flex flex-col gap-6">
    <PSkeleton v-for="i in 4" :key="i" height="150px" class="rounded-xl" />
  </div>
  <div v-else class="flex flex-col gap-6">
    <!-- Warning Message at the Top -->
    <PMessage severity="warn" class="shadow-sm">
      <div class="flex items-center gap-3">
        <i class="pi pi-exclamation-triangle text-xl"></i>
        <p class="text-sm leading-relaxed font-semibold">
          {{ $t('profile.generate_cv_form.warning') }}
        </p>
      </div>
    </PMessage>

    <div class="flex flex-col gap-6">
      <!-- Section: Personal Information -->
      <PPanel toggleable class="overflow-hidden rounded-xl border-neutral-200 shadow-sm">
        <template #header>
          <div class="flex items-center gap-3">
            <div class="bg-primary-50 rounded-lg p-2">
              <i class="pi pi-user text-primary-600"></i>
            </div>
            <span class="font-bold text-neutral-800">{{ $t('profile.generate_cv_form.sections.personal_info') }}</span>
          </div>
        </template>
        <div class="grid grid-cols-1 gap-6 md:grid-cols-3">
          <!-- Photo Upload Section -->
          <div class="flex flex-col gap-3 md:row-span-2">
            <label class="text-xs font-semibold tracking-wider text-neutral-500 uppercase"
              >{{ $t('profile.personal_info.form.picture_label') }} (30x40mm)</label
            >
            <div
              :class="[
                'relative mx-auto flex aspect-[3/4] w-full max-w-[150px] cursor-pointer flex-col items-center justify-center overflow-hidden rounded-lg border-2 border-dashed bg-neutral-50 transition-all hover:bg-neutral-100 md:mx-0',
                submitted && errors.photo ? 'photo-error' : 'border-neutral-300',
              ]"
              @click="fileupload?.choose()"
            >
              <template v-if="previewUrl">
                <img :src="getImageUrl(previewUrl)" alt="CV Photo" class="h-full w-full object-cover" />
                <div
                  class="absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 transition-opacity hover:opacity-100"
                >
                  <i class="pi pi-camera text-2xl text-white"></i>
                </div>
              </template>
              <template v-else>
                <div class="flex flex-col items-center gap-2 p-4 text-center">
                  <i class="pi pi-images text-3xl text-neutral-400"></i>
                  <span class="text-xs font-medium text-neutral-500">30 x 40 mm</span>
                  <span class="text-[10px] text-neutral-400">{{ $t('profile.personal_info.form.choose_file') }}</span>
                </div>
              </template>
            </div>
            <PFileUpload
              ref="fileupload"
              mode="basic"
              name="photo"
              accept="image/*"
              class="hidden"
              auto
              :max-file-size="2000000"
              @select="onFileSelect"
            />
            <p class="text-center text-[10px] text-neutral-400 md:text-left">
              {{ $t('profile.personal_info.form.max_size') }} (JPG, PNG)
            </p>
            <small v-if="submitted && errors.photo" class="text-center text-xs text-red-500 md:text-left">
              {{ $t('profile.generate_cv_form.validation.required_field') }}
            </small>
          </div>

          <div class="grid grid-cols-1 gap-5 md:col-span-2 md:grid-cols-2 lg:grid-cols-2">
            <div class="flex flex-col gap-2">
              <label class="text-xs font-semibold tracking-wider text-neutral-500 uppercase">{{
                $t('profile.generate_cv_form.fields.name')
              }}</label>
              <PInputText
                v-model="form.name"
                :placeholder="$t('profile.generate_cv_form.placeholders.name')"
                :invalid="submitted && !!errors.name"
                fluid
              />
              <small v-if="submitted && errors.name" class="text-xs text-red-500">
                {{ $t('profile.generate_cv_form.validation.required_field') }}
              </small>
            </div>
            <div class="flex flex-col gap-2">
              <label class="text-xs font-semibold tracking-wider text-neutral-500 uppercase">
                {{ $t('profile.generate_cv_form.fields.name_furigana') }} (JA)
              </label>
              <PInputText
                v-model="form.name_furigana"
                :placeholder="$t('profile.generate_cv_form.placeholders.name_furigana')"
                :invalid="submitted && !!errors.name_furigana"
                fluid
              />
              <small v-if="submitted && errors.name_furigana" class="text-xs text-red-500">
                {{
                  errors.name_furigana === 'japanese'
                    ? $t('profile.generate_cv_form.validation.japanese_only')
                    : $t('profile.generate_cv_form.validation.required_field')
                }}
              </small>
            </div>
            <div class="flex flex-col gap-2">
              <label class="text-xs font-semibold tracking-wider text-neutral-500 uppercase">{{
                $t('profile.generate_cv_form.fields.nick_name')
              }}</label>
              <PInputText
                v-model="form.nick_name"
                :placeholder="$t('profile.generate_cv_form.placeholders.nick_name')"
                :invalid="submitted && !!errors.nick_name"
                fluid
              />
              <small v-if="submitted && errors.nick_name" class="text-xs text-red-500">
                {{ $t('profile.generate_cv_form.validation.required_field') }}
              </small>
            </div>
            <div class="flex flex-col gap-2">
              <label class="text-xs font-semibold tracking-wider text-neutral-500 uppercase">{{
                $t('profile.generate_cv_form.fields.gender')
              }}</label>
              <PSelect
                v-model="form.gender"
                :options="genderOptions"
                option-label="label"
                option-value="value"
                class="w-full"
                :invalid="submitted && !!errors.gender"
                :placeholder="$t('profile.generate_cv_form.placeholders.gender')"
              />
              <small v-if="submitted && errors.gender" class="text-xs text-red-500">
                {{ $t('profile.generate_cv_form.validation.required_field') }}
              </small>
            </div>
            <div class="flex flex-col gap-2">
              <label class="text-xs font-semibold tracking-wider text-neutral-500 uppercase">{{
                $t('profile.generate_cv_form.fields.birth_date')
              }}</label>
              <PDatePicker
                v-model="form.birth_date as any"
                date-format="yy-mm-dd"
                show-icon
                :invalid="submitted && !!errors.birth_date"
                fluid
              />
              <small v-if="submitted && errors.birth_date" class="text-xs text-red-500">
                {{ $t('profile.generate_cv_form.validation.required_field') }}
              </small>
            </div>
            <div class="flex flex-col gap-2">
              <label class="text-xs font-semibold tracking-wider text-neutral-500 uppercase">{{
                $t('profile.generate_cv_form.fields.age')
              }}</label>
              <PInputNumber
                v-model="form.age"
                :use-grouping="false"
                :placeholder="$t('profile.generate_cv_form.placeholders.age')"
                fluid
                disabled
                class="rounded-lg bg-neutral-200"
              />
            </div>
            <div class="flex flex-col gap-2">
              <label class="text-xs font-semibold tracking-wider text-neutral-500 uppercase">{{
                $t('profile.generate_cv_form.fields.birth_place')
              }}</label>
              <PInputText
                v-model="form.birth_place"
                :placeholder="$t('profile.generate_cv_form.placeholders.birth_place')"
                :invalid="submitted && !!errors.birth_place"
                fluid
              />
              <small v-if="submitted && errors.birth_place" class="text-xs text-red-500">
                {{ $t('profile.generate_cv_form.validation.required_field') }}
              </small>
            </div>
            <div class="flex flex-col gap-2">
              <label class="text-xs font-semibold tracking-wider text-neutral-500 uppercase">{{
                $t('profile.generate_cv_form.fields.blood_type')
              }}</label>
              <PSelect
                v-model="form.blood_type"
                :options="bloodTypeOptions"
                option-label="label"
                option-value="value"
                class="w-full"
                :invalid="submitted && !!errors.blood_type"
                :placeholder="$t('profile.generate_cv_form.placeholders.blood_type')"
              />
              <small v-if="submitted && errors.blood_type" class="text-xs text-red-500">
                {{ $t('profile.generate_cv_form.validation.required_field') }}
              </small>
            </div>
            <div class="flex flex-col gap-2">
              <label class="text-xs font-semibold tracking-wider text-neutral-500 uppercase">{{
                $t('profile.generate_cv_form.fields.height')
              }}</label>
              <PInputNumber
                v-model="form.height"
                :max-fraction-digits="0"
                fluid
                :invalid="submitted && !!errors.height"
                :placeholder="$t('profile.generate_cv_form.placeholders.height')"
              />
              <small v-if="submitted && errors.height" class="text-xs text-red-500">
                {{ $t('profile.generate_cv_form.validation.required_field') }}
              </small>
            </div>
            <div class="flex flex-col gap-2">
              <label class="text-xs font-semibold tracking-wider text-neutral-500 uppercase">{{
                $t('profile.generate_cv_form.fields.weight')
              }}</label>
              <PInputNumber
                v-model="form.weight"
                :max-fraction-digits="0"
                fluid
                :invalid="submitted && !!errors.weight"
                :placeholder="$t('profile.generate_cv_form.placeholders.weight')"
              />
              <small v-if="submitted && errors.weight" class="text-xs text-red-500">
                {{ $t('profile.generate_cv_form.validation.required_field') }}
              </small>
            </div>
            <div class="flex flex-col gap-2">
              <label class="text-xs font-semibold tracking-wider text-neutral-500 uppercase">{{
                $t('profile.generate_cv_form.fields.religion')
              }}</label>
              <PSelect
                v-model="form.religion"
                :options="religionOptions"
                option-label="label"
                option-value="value"
                class="w-full"
                :invalid="submitted && !!errors.religion"
                :placeholder="$t('profile.generate_cv_form.placeholders.religion')"
              />
              <small v-if="submitted && errors.religion" class="text-xs text-red-500">
                {{ $t('profile.generate_cv_form.validation.required_field') }}
              </small>
            </div>
            <div class="flex flex-col gap-2">
              <label class="text-xs font-semibold tracking-wider text-neutral-500 uppercase">{{
                $t('profile.generate_cv_form.fields.married_status')
              }}</label>
              <PSelect
                v-model="form.married_status"
                :options="marriedStatusOptions"
                option-label="label"
                option-value="value"
                class="w-full"
                :invalid="submitted && !!errors.married_status"
                :placeholder="$t('profile.generate_cv_form.placeholders.married_status')"
              />
              <small v-if="submitted && errors.married_status" class="text-xs text-red-500">
                {{ $t('profile.generate_cv_form.validation.required_field') }}
              </small>
            </div>
            <div class="flex flex-col gap-2">
              <label class="text-xs font-semibold tracking-wider text-neutral-500 uppercase">{{
                $t('profile.generate_cv_form.fields.citizenship')
              }}</label>
              <PAutoComplete
                v-model="form.citizenship"
                :suggestions="filteredCountries"
                :invalid="submitted && !!errors.citizenship"
                :placeholder="$t('profile.generate_cv_form.placeholders.citizenship')"
                dropdown
                fluid
                @complete="searchCountries"
              />
              <small v-if="submitted && errors.citizenship" class="text-xs text-red-500">
                {{ $t('profile.generate_cv_form.validation.required_field') }}
              </small>
            </div>
            <div
              :class="[
                'flex flex-col gap-2 md:col-span-2 lg:col-span-2',
                { 'field-error': submitted && errors.address },
              ]"
            >
              <label class="text-xs font-semibold tracking-wider text-neutral-500 uppercase">{{
                $t('profile.generate_cv_form.fields.address')
              }}</label>
              <PTextarea
                v-model="form.address"
                rows="2"
                auto-resize
                :placeholder="$t('profile.generate_cv_form.placeholders.address')"
                :invalid="submitted && !!errors.address"
                fluid
              />
              <small v-if="submitted && errors.address" class="text-xs text-red-500">
                {{ $t('profile.generate_cv_form.validation.required_field') }}
              </small>
            </div>
          </div>
        </div>
      </PPanel>

      <!-- Section: Education -->
      <PPanel toggleable class="overflow-hidden rounded-xl border-neutral-200 shadow-sm">
        <template #header>
          <div class="flex items-center gap-3">
            <div class="rounded-lg bg-blue-50 p-2">
              <i class="pi pi-graduation-cap text-blue-600"></i>
            </div>
            <span class="font-bold text-neutral-800">{{ $t('profile.generate_cv_form.sections.education') }}</span>
          </div>
        </template>
        <div class="flex flex-col gap-6">
          <div
            v-for="(edu, index) in form.education_histories"
            :key="index"
            class="group relative rounded-xl border border-neutral-200 bg-neutral-50/50 p-5 transition-all hover:border-blue-200 hover:bg-blue-50/30"
          >
            <div class="grid grid-cols-1 gap-5 md:grid-cols-2">
              <!-- School Name (Full Width) -->
              <div class="flex flex-col gap-2 md:col-span-2">
                <label class="text-xs font-semibold tracking-wider text-neutral-500 uppercase">{{
                  $t('profile.generate_cv_form.fields.school_name')
                }}</label>
                <PInputText
                  v-model="edu.school_name"
                  :placeholder="$t('profile.generate_cv_form.placeholders.school_name')"
                  :invalid="submitted && !!errors[`edu_${index}_school_name`]"
                  fluid
                />
                <small v-if="submitted && errors[`edu_${index}_school_name`]" class="text-xs text-red-500">
                  {{ $t('profile.generate_cv_form.validation.required_field') }}
                </small>
              </div>

              <!-- Education Level & School Type -->
              <div class="flex flex-col gap-2">
                <label class="text-xs font-semibold tracking-wider text-neutral-500 uppercase">{{
                  $t('profile.generate_cv_form.fields.education_level')
                }}</label>
                <PSelect
                  v-model="edu.education_level"
                  :options="educationLevelOptions"
                  option-label="label"
                  option-value="value"
                  class="w-full"
                  :invalid="submitted && !!errors[`edu_${index}_education_level`]"
                  :placeholder="$t('profile.generate_cv_form.placeholders.education_level')"
                />
                <small v-if="submitted && errors[`edu_${index}_education_level`]" class="text-xs text-red-500">
                  {{ $t('profile.generate_cv_form.validation.required_field') }}
                </small>
              </div>
              <div class="flex flex-col gap-2">
                <label class="text-xs font-semibold tracking-wider text-neutral-500 uppercase">{{
                  $t('profile.generate_cv_form.fields.school_type')
                }}</label>
                <PSelect
                  v-model="edu.school_type"
                  :options="schoolTypeOptions"
                  option-label="label"
                  option-value="value"
                  class="w-full"
                  :invalid="submitted && !!errors[`edu_${index}_school_type`]"
                  :placeholder="$t('profile.generate_cv_form.placeholders.school_type')"
                />
                <small v-if="submitted && errors[`edu_${index}_school_type`]" class="text-xs text-red-500">
                  {{ $t('profile.generate_cv_form.validation.required_field') }}
                </small>
              </div>

              <!-- Major & Category -->
              <div class="flex flex-col gap-2">
                <label class="text-xs font-semibold tracking-wider text-neutral-500 uppercase">{{
                  $t('profile.generate_cv_form.fields.major')
                }}</label>
                <PInputText
                  v-model="edu.major"
                  :placeholder="
                    edu.education_level === '小学' || edu.education_level === '中学'
                      ? '-'
                      : $t('profile.generate_cv_form.placeholders.major')
                  "
                  :invalid="submitted && !!errors[`edu_${index}_major`]"
                  :disabled="edu.education_level === '小学' || edu.education_level === '中学'"
                  fluid
                />
                <small v-if="submitted && errors[`edu_${index}_major`]" class="text-xs text-red-500">
                  {{ $t('profile.generate_cv_form.validation.required_field') }}
                </small>
              </div>
              <div class="flex flex-col gap-2">
                <label class="text-xs font-semibold tracking-wider text-neutral-500 uppercase">{{
                  $t('profile.generate_cv_form.fields.ownership')
                }}</label>
                <PSelect
                  v-model="edu.ownership"
                  :options="ownershipOptions"
                  option-label="label"
                  option-value="value"
                  class="w-full"
                  :invalid="submitted && !!errors[`edu_${index}_ownership`]"
                  :placeholder="$t('profile.generate_cv_form.placeholders.ownership')"
                />
                <small v-if="submitted && errors[`edu_${index}_ownership`]" class="text-xs text-red-500">
                  {{ $t('profile.generate_cv_form.validation.required_field') }}
                </small>
              </div>

              <!-- Periods (Side-by-Side) -->
              <div class="flex flex-col gap-2">
                <label class="text-xs font-semibold tracking-wider text-neutral-500 uppercase">{{
                  $t('profile.generate_cv_form.fields.start_periode')
                }}</label>
                <PDatePicker
                  v-model="edu.start_periode as any"
                  view="month"
                  date-format="yy/mm"
                  show-icon
                  :invalid="submitted && !!errors[`edu_${index}_start_periode`]"
                  fluid
                />
                <small v-if="submitted && errors[`edu_${index}_start_periode`]" class="text-xs text-red-500">
                  {{ $t('profile.generate_cv_form.validation.required_field') }}
                </small>
              </div>
              <div class="flex flex-col gap-2">
                <label class="text-xs font-semibold tracking-wider text-neutral-500 uppercase">{{
                  $t('profile.generate_cv_form.fields.end_periode')
                }}</label>
                <PDatePicker
                  v-model="edu.end_periode as any"
                  view="month"
                  date-format="yy/mm"
                  show-icon
                  :invalid="submitted && !!errors[`edu_${index}_end_periode`]"
                  fluid
                />
                <small v-if="submitted && errors[`edu_${index}_end_periode`]" class="text-xs text-red-500">
                  {{ $t('profile.generate_cv_form.validation.required_field') }}
                </small>
              </div>
            </div>
            <div class="mt-4 flex justify-end border-t border-neutral-100 pt-3">
              <PButton
                icon="pi pi-trash"
                label="Remove"
                severity="danger"
                text
                size="small"
                :disabled="form.education_histories.length <= 1"
                @click="removeEducation(index)"
              />
            </div>
          </div>
          <PButton
            outlined
            severity="secondary"
            class="!border-dashed !border-neutral-300 !bg-neutral-50 hover:!bg-neutral-100"
            :label="$t('profile.generate_cv_form.buttons.add_education')"
            icon="pi pi-plus"
            @click="addEducation"
          />
        </div>
      </PPanel>

      <!-- Section: Work Experience -->
      <PPanel toggleable class="overflow-hidden rounded-xl border-neutral-200 shadow-sm">
        <template #header>
          <div class="flex items-center gap-3">
            <div class="rounded-lg bg-orange-50 p-2">
              <i class="pi pi-briefcase text-orange-600"></i>
            </div>
            <span class="font-bold text-neutral-800">{{
              $t('profile.generate_cv_form.sections.work_experience')
            }}</span>
          </div>
        </template>
        <div class="flex flex-col gap-6">
          <div
            v-for="(work, index) in form.work_experiences"
            :key="index"
            class="group relative rounded-xl border border-neutral-200 bg-neutral-50/50 p-5 transition-all hover:border-orange-200 hover:bg-orange-50/30"
          >
            <div class="grid grid-cols-1 gap-5 md:grid-cols-2">
              <div class="flex flex-col gap-2 md:col-span-2">
                <label class="optional-label text-xs font-semibold tracking-wider text-neutral-500 uppercase">{{
                  $t('profile.generate_cv_form.fields.company_name')
                }}</label>
                <PInputText
                  v-model="work.company_name"
                  :placeholder="$t('profile.generate_cv_form.placeholders.company_name')"
                  :invalid="submitted && !!errors[`work_${index}_company_name`]"
                  fluid
                />
                <small v-if="submitted && errors[`work_${index}_company_name`]" class="text-xs text-red-500">
                  {{ $t('profile.generate_cv_form.validation.required_field') }}
                </small>
              </div>
              <div class="flex flex-col gap-2">
                <label class="optional-label text-xs font-semibold tracking-wider text-neutral-500 uppercase">{{
                  $t('profile.generate_cv_form.fields.start_periode')
                }}</label>
                <PDatePicker
                  v-model="work.start_periode as any"
                  view="month"
                  date-format="yy/mm"
                  show-icon
                  :invalid="submitted && !!errors[`work_${index}_start_periode`]"
                  fluid
                />
                <small v-if="submitted && errors[`work_${index}_start_periode`]" class="text-xs text-red-500">
                  {{ $t('profile.generate_cv_form.validation.required_field') }}
                </small>
              </div>
              <div class="flex flex-col gap-2">
                <label class="optional-label text-xs font-semibold tracking-wider text-neutral-500 uppercase">{{
                  $t('profile.generate_cv_form.fields.end_periode')
                }}</label>
                <PDatePicker
                  v-model="work.end_periode as any"
                  view="month"
                  date-format="yy/mm"
                  show-icon
                  :invalid="submitted && !!errors[`work_${index}_end_periode`]"
                  fluid
                />
                <small v-if="submitted && errors[`work_${index}_end_periode`]" class="text-xs text-red-500">
                  {{ $t('profile.generate_cv_form.validation.required_field') }}
                </small>
              </div>
              <div class="flex flex-col gap-2 md:col-span-2">
                <label class="optional-label text-xs font-semibold tracking-wider text-neutral-500 uppercase">
                  {{ $t('profile.generate_cv_form.fields.description') }} (JA)
                </label>
                <PTextarea
                  v-model="work.description"
                  rows="2"
                  auto-resize
                  :placeholder="$t('profile.generate_cv_form.placeholders.description')"
                  :invalid="submitted && !!errors[`work_${index}_description`]"
                  fluid
                />
                <small v-if="submitted && errors[`work_${index}_description`]" class="text-xs text-red-500">
                  {{
                    errors[`work_${index}_description`] === 'japanese'
                      ? $t('profile.generate_cv_form.validation.japanese_only')
                      : $t('profile.generate_cv_form.validation.required_field')
                  }}
                </small>
              </div>
            </div>
            <div class="mt-4 flex justify-end border-t border-neutral-100 pt-3">
              <PButton
                icon="pi pi-trash"
                label="Remove"
                severity="danger"
                text
                size="small"
                @click="removeWorkExperience(index)"
              />
            </div>
          </div>
          <PButton
            outlined
            severity="secondary"
            class="!border-dashed !border-neutral-300 !bg-neutral-50 hover:!bg-neutral-100"
            :label="$t('profile.generate_cv_form.buttons.add_work')"
            icon="pi pi-plus"
            @click="addWorkExperience"
          />
        </div>
      </PPanel>

      <!-- Section: Additional Info -->
      <PPanel toggleable class="overflow-hidden rounded-xl border-neutral-200 shadow-sm">
        <template #header>
          <div class="flex items-center gap-3">
            <div class="rounded-lg bg-neutral-100 p-2">
              <i class="pi pi-info-circle text-neutral-600"></i>
            </div>
            <span class="font-bold text-neutral-800">{{
              $t('profile.generate_cv_form.sections.additional_info')
            }}</span>
          </div>
        </template>
        <div class="grid grid-cols-1 gap-5 md:grid-cols-2">
          <!-- Japanese Language Pairing -->
          <div class="flex flex-col gap-2">
            <label class="text-xs font-semibold tracking-wider text-neutral-500 uppercase">{{
              $t('profile.generate_cv_form.fields.japanese_certification')
            }}</label>
            <PSelect
              v-model="form.japanese_certification"
              :options="japaneseCertificationOptions"
              option-label="label"
              option-value="value"
              class="w-full"
              :invalid="submitted && !!errors.japanese_certification"
              :placeholder="$t('profile.generate_cv_form.placeholders.japanese_certification')"
            />
            <small v-if="submitted && errors.japanese_certification" class="text-xs text-red-500">
              {{ $t('profile.generate_cv_form.validation.required_field') }}
            </small>
          </div>
          <div class="flex flex-col gap-2">
            <label class="text-xs font-semibold tracking-wider text-neutral-500 uppercase">{{
              $t('profile.generate_cv_form.fields.japanese_score')
            }}</label>
            <PInputText
              v-model="form.japanese_score"
              :placeholder="$t('profile.generate_cv_form.placeholders.japanese_score')"
              :invalid="submitted && !!errors.japanese_score"
              :disabled="form.japanese_certification === '無'"
              fluid
            />
            <small v-if="submitted && errors.japanese_score" class="text-xs text-red-500">
              {{
                errors.japanese_score === 'japanese'
                  ? $t('profile.generate_cv_form.validation.japanese_only')
                  : $t('profile.generate_cv_form.validation.required_field')
              }}
            </small>
          </div>

          <!-- SSW Pairing -->
          <div class="flex flex-col gap-2">
            <label class="text-xs font-semibold tracking-wider text-neutral-500 uppercase">{{
              $t('profile.generate_cv_form.fields.ssw_certificate')
            }}</label>
            <PSelect
              v-model="form.ssw_certificate"
              :options="sswCertificateOptions"
              option-label="label"
              option-value="value"
              class="w-full"
              :invalid="submitted && !!errors.ssw_certificate"
              :placeholder="$t('profile.generate_cv_form.placeholders.ssw_certificate')"
            />
            <small v-if="submitted && errors.ssw_certificate" class="text-xs text-red-500">
              {{ $t('profile.generate_cv_form.validation.required_field') }}
            </small>
          </div>
          <div class="flex flex-col gap-2">
            <label class="text-xs font-semibold tracking-wider text-neutral-500 uppercase">Senmonkyu</label>
            <PSelect
              v-model="form.ssw_level"
              :options="statusOptions"
              option-label="label"
              option-value="value"
              class="w-full"
              :invalid="submitted && !!errors.ssw_level"
              :placeholder="$t('profile.generate_cv_form.placeholders.ssw_level')"
            />
            <small v-if="submitted && errors.ssw_level" class="text-xs text-red-500">
              {{ $t('profile.generate_cv_form.validation.required_field') }}
            </small>
          </div>

          <!-- SIM & COE -->
          <div class="flex flex-col gap-2">
            <label class="text-xs font-semibold tracking-wider text-neutral-500 uppercase">{{
              $t('profile.generate_cv_form.fields.sim')
            }}</label>
            <PSelect
              v-model="form.sim"
              :options="simOptions"
              option-label="label"
              option-value="value"
              class="w-full"
              :invalid="submitted && !!errors.sim"
              :placeholder="$t('profile.generate_cv_form.placeholders.sim')"
            />
            <small v-if="submitted && errors.sim" class="text-xs text-red-500">
              {{ $t('profile.generate_cv_form.validation.required_field') }}
            </small>
          </div>
          <div class="flex flex-col gap-2">
            <label class="text-xs font-semibold tracking-wider text-neutral-500 uppercase">{{
              $t('profile.generate_cv_form.fields.coe_application_history')
            }}</label>
            <PSelect
              v-model="form.coe_application_history"
              :options="coeHistoryOptions"
              option-label="label"
              option-value="value"
              class="w-full"
              :invalid="submitted && !!errors.coe_application_history"
              :placeholder="$t('profile.generate_cv_form.placeholders.coe_application_history')"
            />
            <small v-if="submitted && errors.coe_application_history" class="text-xs text-red-500">
              {{ $t('profile.generate_cv_form.validation.required_field') }}
            </small>
          </div>

          <!-- Japan Entry/Exit History -->
          <div class="flex flex-col gap-2 md:col-span-2">
            <div class="grid grid-cols-1 gap-5 md:grid-cols-3">
              <div class="flex flex-col gap-2">
                <label class="text-xs font-semibold tracking-wider text-neutral-500 uppercase">{{
                  $t('profile.generate_cv_form.fields.japan_entry_exit_count')
                }}</label>
                <PInputNumber
                  v-model="form.japan_entry_exit_count as number"
                  :invalid="submitted && !!errors.japan_entry_exit_count"
                  fluid
                  @input="(e) => (form.japan_entry_exit_count = e.value as number)"
                />
                <small v-if="submitted && errors.japan_entry_exit_count" class="text-xs text-red-500">
                  {{ $t('profile.generate_cv_form.validation.required_field') }}
                </small>
              </div>
              <div class="flex flex-col gap-2">
                <label
                  :class="[
                    'text-xs font-semibold tracking-wider text-neutral-500 uppercase',
                    { 'optional-label': !form.japan_entry_exit_count || form.japan_entry_exit_count <= 0 },
                  ]"
                >
                  {{ $t('profile.generate_cv_form.fields.latest_japan_entry_date') }}
                </label>
                <PDatePicker
                  v-model="form.latest_japan_entry_date as any"
                  date-format="yy-mm-dd"
                  show-icon
                  :invalid="submitted && !!errors.latest_japan_entry_date"
                  :disabled="!form.japan_entry_exit_count || form.japan_entry_exit_count <= 0"
                  fluid
                />
                <small v-if="submitted && errors.latest_japan_entry_date" class="text-xs text-red-500">
                  {{ $t('profile.generate_cv_form.validation.required_field') }}
                </small>
              </div>
              <div class="flex flex-col gap-2">
                <label
                  :class="[
                    'text-xs font-semibold tracking-wider text-neutral-500 uppercase',
                    { 'optional-label': !form.japan_entry_exit_count || form.japan_entry_exit_count <= 0 },
                  ]"
                >
                  {{ $t('profile.generate_cv_form.fields.latest_japan_exit_date') }}
                </label>
                <PDatePicker
                  v-model="form.latest_japan_exit_date as any"
                  date-format="yy-mm-dd"
                  show-icon
                  :invalid="submitted && !!errors.latest_japan_exit_date"
                  :disabled="!form.japan_entry_exit_count || form.japan_entry_exit_count <= 0"
                  fluid
                />
                <small v-if="submitted && errors.latest_japan_exit_date" class="text-xs text-red-500">
                  {{ $t('profile.generate_cv_form.validation.required_field') }}
                </small>
              </div>
            </div>
          </div>

          <!-- Self Appeal -->
          <div class="flex flex-col gap-2 md:col-span-2">
            <label class="text-xs font-semibold tracking-wider text-neutral-500 uppercase">
              {{ $t('profile.generate_cv_form.fields.self_appeal') }} (JA)
            </label>
            <PTextarea
              v-model="form.self_appeal"
              rows="3"
              auto-resize
              :placeholder="$t('profile.generate_cv_form.placeholders.self_appeal')"
              :invalid="submitted && !!errors.self_appeal"
              fluid
            />
            <small v-if="submitted && errors.self_appeal" class="text-xs text-red-500">
              {{
                errors.self_appeal === 'japanese'
                  ? $t('profile.generate_cv_form.validation.japanese_only')
                  : $t('profile.generate_cv_form.validation.required_field')
              }}
            </small>
          </div>
        </div>
      </PPanel>

      <!-- Section: Family -->
      <PPanel toggleable class="overflow-hidden rounded-xl border-neutral-200 shadow-sm">
        <template #header>
          <div class="flex items-center gap-3">
            <div class="rounded-lg bg-green-50 p-2">
              <i class="pi pi-users text-green-600"></i>
            </div>
            <span class="font-bold text-neutral-800">{{ $t('profile.generate_cv_form.sections.family') }}</span>
          </div>
        </template>
        <div class="flex flex-col gap-6">
          <div
            v-for="(fam, index) in form.family_members"
            :key="index"
            class="group relative rounded-xl border border-neutral-200 bg-neutral-50/50 p-5 transition-all hover:border-green-200 hover:bg-green-50/30"
          >
            <div class="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-4">
              <div class="flex flex-col gap-2 lg:col-span-1">
                <label class="text-xs font-semibold tracking-wider text-neutral-500 uppercase">{{
                  $t('profile.generate_cv_form.fields.name')
                }}</label>
                <PInputText
                  v-model="fam.name"
                  :placeholder="$t('profile.generate_cv_form.placeholders.name')"
                  :invalid="submitted && !!errors[`fam_${index}_name`]"
                  fluid
                />
                <small v-if="submitted && errors[`fam_${index}_name`]" class="text-xs text-red-500">
                  {{ $t('profile.generate_cv_form.validation.required_field') }}
                </small>
              </div>
              <div class="flex flex-col gap-2 lg:col-span-1">
                <label class="text-xs font-semibold tracking-wider text-neutral-500 uppercase">
                  {{ $t('profile.generate_cv_form.fields.relationship') }} (JA)
                </label>
                <PInputText
                  v-model="fam.relationship"
                  :placeholder="$t('profile.generate_cv_form.placeholders.relationship')"
                  :invalid="submitted && !!errors[`fam_${index}_relationship`]"
                  fluid
                />
                <small v-if="submitted && errors[`fam_${index}_relationship`]" class="text-xs text-red-500">
                  {{
                    errors[`fam_${index}_relationship`] === 'japanese'
                      ? $t('profile.generate_cv_form.validation.japanese_only')
                      : $t('profile.generate_cv_form.validation.required_field')
                  }}
                </small>
              </div>
              <div class="flex flex-col gap-2 lg:col-span-1">
                <label class="text-xs font-semibold tracking-wider text-neutral-500 uppercase">{{
                  $t('profile.generate_cv_form.fields.age')
                }}</label>
                <PInputNumber
                  v-model="fam.age as number"
                  :use-grouping="false"
                  :invalid="submitted && !!errors[`fam_${index}_age`]"
                  fluid
                />
                <small v-if="submitted && errors[`fam_${index}_age`]" class="text-xs text-red-500">
                  {{ $t('profile.generate_cv_form.validation.required_field') }}
                </small>
              </div>
              <div class="flex flex-col gap-2 lg:col-span-1">
                <label class="text-xs font-semibold tracking-wider text-neutral-500 uppercase">
                  {{ $t('profile.generate_cv_form.fields.job') }} (JA)
                </label>
                <PInputText
                  v-model="fam.job"
                  :placeholder="$t('profile.generate_cv_form.placeholders.job')"
                  :invalid="submitted && !!errors[`fam_${index}_job`]"
                  fluid
                />
                <small v-if="submitted && errors[`fam_${index}_job`]" class="text-xs text-red-500">
                  {{
                    errors[`fam_${index}_job`] === 'japanese'
                      ? $t('profile.generate_cv_form.validation.japanese_only')
                      : $t('profile.generate_cv_form.validation.required_field')
                  }}
                </small>
              </div>
            </div>
            <div class="mt-4 flex justify-end border-t border-neutral-100 pt-3">
              <PButton
                icon="pi pi-trash"
                label="Remove"
                severity="danger"
                text
                size="small"
                :disabled="form.family_members.length <= 1"
                @click="removeFamilyMember(index)"
              />
            </div>
          </div>
          <PButton
            outlined
            severity="secondary"
            class="!border-dashed !border-neutral-300 !bg-neutral-50 hover:!bg-neutral-100"
            :label="$t('profile.generate_cv_form.buttons.add_family')"
            icon="pi pi-plus"
            @click="addFamilyMember"
          />
        </div>
      </PPanel>
    </div>

    <!-- Footer Actions -->
    <div class="sticky bottom-0 z-20 -mx-6 mt-6 -mb-6 border-t border-neutral-200 bg-white/95 p-4 backdrop-blur sm:p-6">
      <div class="grid grid-cols-2 gap-2 sm:flex sm:justify-end sm:gap-3">
        <PButton
          :label="$t('profile.personal_info.cancel')"
          outlined
          severity="secondary"
          class="w-full justify-center sm:w-auto sm:min-w-[100px]"
          @click="$emit('update:visible', false)"
        />
        <PButton
          :label="$t('profile.generate_cv_form.buttons.preview')"
          outlined
          severity="info"
          icon="pi pi-eye"
          class="w-full justify-center sm:w-auto sm:min-w-[100px]"
          @click="showPdfPreview = true"
        />
        <PButton
          :label="$t('profile.generate_cv_form.buttons.save_draft')"
          :loading="isSavingDraft"
          outlined
          severity="success"
          icon="pi pi-save"
          class="w-full justify-center sm:w-auto sm:min-w-[120px]"
          @click="handleSaveDraft"
        />
        <PButton
          :label="
            store.loading.save || pdfGenerating
              ? $t('profile.generate_cv_form.buttons.generating')
              : $t('profile.generate_cv_form.buttons.generate')
          "
          :loading="store.loading.save || pdfGenerating"
          icon="pi pi-check"
          class="w-full justify-center sm:w-auto sm:min-w-[120px]"
          @click="handleSubmit"
        />
      </div>
    </div>
  </div>

  <!-- PDF Preview Dialog -->
  <PDialog
    v-model:visible="showPdfPreview"
    :header="$t('profile.generate_cv_form.buttons.preview')"
    modal
    dismissable-mask
    class="w-[95vw] max-w-[950px] md:w-full"
    content-class="p-0 !overflow-y-auto !overflow-x-auto max-h-[75vh]"
  >
    <div class="flex min-w-max flex-col items-center bg-neutral-100 p-4 md:p-8">
      <div class="shadow-2xl">
        <CvPdfTemplate :data="form" />
      </div>
    </div>
    <template #footer>
      <div class="flex justify-end gap-2 p-4">
        <PButton label="Download PDF" icon="pi pi-download" :loading="pdfGenerating" @click="downloadPdf" />
        <PButton label="Close" severity="secondary" outlined @click="showPdfPreview = false" />
      </div>
    </template>
  </PDialog>

  <!-- Hidden PDF Template for background generation -->
  <div style="position: absolute; left: -9999px; top: -9999px; overflow: hidden">
    <div id="cv-pdf-content-hidden" style="width: 210mm; background: #fff">
      <CvPdfTemplate :data="form" />
    </div>
  </div>

  <PDialog
    v-model:visible="showModalConfirm"
    modal
    :header="$t('profile.generate_cv_form.modal_confirmation.title')"
    pt:title:class="font-bold sm:text-2xl text-xl break-words"
    pt:mask:class="px-4"
  >
    <p class="break-words">{{ $t('profile.generate_cv_form.modal_confirmation.message') }}</p>
    <div
      class="mt-8 flex flex-col-reverse gap-2 border-t border-neutral-100 pt-6 pb-2 sm:flex-row sm:justify-end sm:gap-3"
    >
      <PButton
        :label="$t('profile.personal_info.cancel')"
        outlined
        severity="secondary"
        class="w-full justify-center sm:w-auto sm:min-w-[100px]"
        @click="() => (showModalConfirm = false)"
      />
      <PButton
        :label="$t('profile.generate_cv_form.buttons.save_draft')"
        :loading="isSavingDraft"
        outlined
        severity="success"
        icon="pi pi-save"
        class="w-full justify-center sm:w-auto sm:min-w-[120px]"
        @click="handleSaveDraft"
      />
    </div>
  </PDialog>
</template>

<style scoped>
label {
  overflow-wrap: anywhere;
  word-break: break-word;
}

:deep(.p-panel-content) {
  padding: 1rem;
  border-bottom-left-radius: 0.75rem;
  border-bottom-right-radius: 0.75rem;
}
:deep(.p-panel-header) {
  background: #fcfcfc;
  padding: 0.75rem 1rem;
  border-top-left-radius: 0.75rem;
  border-top-right-radius: 0.75rem;
  border-bottom: 1px solid #f0f0f0;
}

@media (min-width: 640px) {
  :deep(.p-panel-content) {
    padding: 1.5rem;
  }
  :deep(.p-panel-header) {
    padding: 1rem 1.5rem;
  }
}
:deep(.p-inputtext),
:deep(.p-select),
:deep(.p-select-label),
:deep(.p-datepicker-input),
:deep(.p-inputnumber-input),
:deep(.p-autocomplete-input) {
  border-radius: 0.5rem;
  padding: 0.5rem 0.875rem !important;
  font-size: 0.875rem;
  height: 42px;
  display: flex;
  align-items: center;
}

:deep(.p-autocomplete) {
  display: flex;
  width: 100%;
}

:deep(.p-autocomplete-input) {
  border-top-right-radius: 0 !important;
  border-bottom-right-radius: 0 !important;
  width: 100%;
}

:deep(.p-autocomplete-dropdown) {
  border-top-left-radius: 0 !important;
  border-bottom-left-radius: 0 !important;
  border-left: none !important;
  background: #f8fafc !important;
  border-color: #cbd5e1 !important;
  color: #64748b !important;
  width: 42px !important;
  height: 42px !important;
}

:deep(.p-autocomplete-dropdown:hover) {
  background: #f1f5f9 !important;
}

:deep(.p-autocomplete-panel) {
  border-radius: 0.75rem !important;
  box-shadow:
    0 10px 15px -3px rgba(0, 0, 0, 0.1),
    0 4px 6px -2px rgba(0, 0, 0, 0.05) !important;
  border: 1px solid #e2e8f0 !important;
  margin-top: 4px !important;
}

:deep(.p-autocomplete-item) {
  padding: 0.75rem 1rem !important;
  font-size: 0.875rem !important;
  color: #334155 !important;
  transition: all 0.2s !important;
}

:deep(.p-autocomplete-item.p-highlight) {
  background: #eff6ff !important;
  color: #2563eb !important;
}

:deep(.p-select-label) {
  padding-left: 0 !important;
  padding-right: 0 !important;
}

/* Fix for DatePicker with icon separation */
:deep(.p-datepicker:has(.p-datepicker-dropdown)) .p-datepicker-input {
  border-top-right-radius: 0 !important;
  border-bottom-right-radius: 0 !important;
}

:deep(.p-datepicker-dropdown) {
  border-top-left-radius: 0 !important;
  border-bottom-left-radius: 0 !important;
  border-left: none !important;
  background: #f8fafc !important;
  border-color: #cbd5e1 !important;
  color: #64748b !important;
}

:deep(.p-datepicker-dropdown:hover) {
  background: #f1f5f9 !important;
}

:deep(.p-message-warn) {
  border-left: 4px solid #f59e0b;
  border-radius: 0.75rem;
}

/* Required field asterisk */
label:not(.optional-label)::after {
  content: ' *';
  color: #ef4444;
  font-weight: 700;
}

/* Error state for form fields */
.field-error :deep(.p-inputtext),
.field-error :deep(.p-select),
.field-error :deep(.p-datepicker-input),
.field-error :deep(.p-inputnumber-input),
.field-error :deep(.p-textarea) {
  border-color: #ef4444 !important;
  box-shadow: 0 0 0 1px rgba(239, 68, 68, 0.2) !important;
}

.field-error label {
  color: #ef4444 !important;
}

/* Photo upload error */
.photo-error {
  border-color: #ef4444 !important;
  box-shadow: 0 0 0 2px rgba(239, 68, 68, 0.2) !important;
}
</style>
