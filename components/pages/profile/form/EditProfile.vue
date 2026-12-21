<script setup lang="ts">
import { yupResolver } from '@primevue/forms/resolvers/yup';
import type { ProfileForm } from '~/types/profile';
import * as yup from 'yup';
import type { FormSubmitEvent } from '@primevue/forms/form';
import { format } from 'date-fns';
import type { ComponentPublicInstance } from 'vue';
import { Cropper } from 'vue-advanced-cropper';
import 'vue-advanced-cropper/dist/style.css';

interface WilayahItem {
  name: string;
  code: string;
  province_code?: string;
}

interface FormInstance extends ComponentPublicInstance {
  submit: () => void;
}

const toast = useToast();
const { updateProfile } = useProfileStore();

const fileupload = ref();
const previewUrl = ref<string | null>(null);
const fileType = ref<string>('image/jpeg');
const fileInput = ref<HTMLInputElement | null>(null);
const cropperRef = ref();
const croppedImage = ref<string | null>(null);
const imageCrop = ref<string | null>(null);
const showImageCropper = ref(false);
const triggerSelect = (): void => {
  fileInput.value?.click();
};

const userData = useState<ProfileForm>('user-data', () => {
  const saved = localStorage.getItem('user');
  return saved ? JSON.parse(saved) : ({} as ProfileForm);
});

const { t } = useI18n();
const store = useProfileStore();

const forms = reactive<ProfileForm>({
  picture: null,
  full_name: '',
  birth_place: '',
  birth_date: '',
  age: 0,
  gender: '',
  phone: '',
  email: '',
  marital_status: '',
  nationality: '',
  line_id: '',
  instagram: '',
  x: '',
  facebook: '',
  linkedin: '',
  address: '',
  province: '',
  city: '',
  postal_code: '',
  self_description: '',
  cv: null,
  generated_cv: null,
});

const formRef = ref<FormInstance | null>(null);

const birthDateModel = computed<Date | null>({
  get: () =>
    forms.birth_date
      ? typeof forms.birth_date !== 'string'
        ? (forms.birth_date as Date)
        : new Date(forms.birth_date as string)
      : null,
  set: (val: Date | null) => {
    forms.birth_date = val ? format(val, 'yyyy-MM-dd') : null;
  },
});

const resolver = computed(() =>
  yupResolver(
    yup.object().shape({
      picture: yup.mixed().required(t('profile.personal_info.form.picture_required')),
      full_name: yup.string().required(t('profile.personal_info.form.fullname_required')),
      birth_place: yup.string().required(t('profile.personal_info.form.birthplace_required')),
      birth_date: yup.date().required(t('profile.personal_info.form.birthdate_required')),
      age: yup.number().required(t('profile.personal_info.form.age_required')),
      phone: yup.string().required(t('profile.personal_info.form.phone_required')),
      gender: yup.string().required(t('profile.personal_info.form.gender_required')),
      email: yup
        .string()
        .email(t('profile.personal_info.form.email_invalid'))
        .required(t('profile.personal_info.form.email_required')),
      marital_status: yup.string().required(t('profile.personal_info.form.marital_required')),
      nationality: yup.string().required(t('profile.personal_info.form.nationality_required')),
      line_id: yup.string().nullable(),
      instagram: yup.string().nullable(),
      x: yup.string().nullable(),
      facebook: yup.string().nullable(),
      linkedin: yup.string().nullable(),
      address: yup.string().required(t('profile.personal_info.form.address_required')),
      province: yup.string().required(t('profile.personal_info.form.province_required')),
      city: yup.string().required(t('profile.personal_info.form.city_required')),
      postal_code: yup.number().required(t('profile.personal_info.form.postal_required')),
      self_description: yup.string().nullable(),
      cv: yup.mixed().nullable(),
    }),
  ),
);

const gender = computed(() => [
  { label: t('profile.personal_info.form.gender_options.male'), value: 'male' },
  { label: t('profile.personal_info.form.gender_options.female'), value: 'female' },
]);

const placeOfBirth = ref<{ label: string; value: string }[]>([]);

const maritalStatus = computed(() => [
  { label: t('profile.personal_info.form.marital_options.married'), value: 'married' },
  { label: t('profile.personal_info.form.marital_options.single'), value: 'single' },
]);

const nationalities = [{ label: 'Indonesia', value: 'Indonesia' }];

const provinces = ref<{ label: string; value: string }[]>([]);
const cities = ref<{ label: string; value: string }[]>([]);

const onFormSubmit = async ({ valid, values }: FormSubmitEvent) => {
  try {
    if (!valid) {
      setTimeout(() => {
        const firstError = document.querySelector(
          '.p-message, .p-error, .p-invalid, [data-pc-name="message"], [data-p-invalid="true"]',
        ) as HTMLElement;
        if (firstError) {
          firstError.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      }, 100);
      return false;
    }

    const supabase = useSupabase();
    const user = JSON.parse(localStorage.getItem('user') || '{}');
    const userId = user.id || user.uuid;
    const formsCopy = { ...forms };
    store.loading.save = true;

    if (formsCopy.picture instanceof File) {
      const file = formsCopy.picture;
      const fileExt = file.name.split('.').pop();
      const filePath = `accounts/${userId}/pictures/${crypto.randomUUID()}.${fileExt}`;

      const { data, error } = await supabase.storage.from('Uploads').upload(filePath, file, {
        cacheControl: '3600',
        upsert: true,
      });

      if (error) throw error;
      formsCopy.picture = data.path;
    }

    if (formsCopy.cv instanceof File) {
      const file = formsCopy.cv;
      const fileExt = file.name.split('.').pop();
      const filePath = `accounts/${userId}/cv/${crypto.randomUUID()}.${fileExt}`;

      const { data, error } = await supabase.storage.from('Uploads').upload(filePath, file, {
        cacheControl: '3600',
        upsert: true,
      });

      if (error) throw error;
      formsCopy.cv = data.path;
    }

    const payload: Partial<ProfileForm> & Record<string, unknown> = { ...formsCopy };

    Object.keys(payload).forEach((key) => {
      const value = payload[key];
      if (value instanceof Date) {
        payload[key] = format(value, 'yyyy-MM-dd');
      }

      if (key === 'province') {
        const selectedProvince = provinces.value.find((p) => p.value === value);
        if (selectedProvince) {
          payload[key] = selectedProvince.label;
        }
      }
    });

    const res = await updateProfile(payload as ProfileForm);

    if (res && Array.isArray(res) && res.length > 0) {
      const updatedProfile = res[0] as ProfileForm;
      const oldProfile = JSON.parse(localStorage.getItem('user') || '{}');

      const mergedProfile = {
        ...(updatedProfile as object),
        age: oldProfile.age,
        email: oldProfile.email,
      };

      localStorage.setItem('user', JSON.stringify(mergedProfile));
    }

    window.location.reload();
    return true;
  } catch (error) {
    console.error('Failed to upload:', error);
    return false;
  }
};

interface FileUploadSelectEvent {
  files?: File[];
}

const onFileSelect = (event: FileUploadSelectEvent) => {
  const file = event.files?.[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = () => {
    previewUrl.value = reader.result as string;
  };
  reader.readAsDataURL(file);

  forms.picture = file;

  fileupload.value?.clear();
};

function onFileChange(e: Event) {
  const file = (e.target as HTMLInputElement).files?.[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    imageCrop.value = reader.result as string;
    croppedImage.value = null;
    fileType.value = file.type;
  };
  reader.readAsDataURL(file);
}

function removeImage() {
  imageCrop.value = null;
  croppedImage.value = null;
  if (fileInput.value) fileInput.value.value = '';
}

function uploadImage() {
  const cropper = cropperRef.value;
  if (cropper) {
    const canvas = cropper.getResult().canvas;
    if (canvas) {
      previewUrl.value = canvas.toDataURL();
      croppedImage.value = null;
      imageCrop.value = null;
      showImageCropper.value = false;
      canvas.toBlob(
        (blob: Blob | null) => {
          if (blob) {
            const extension = fileType.value.split('/')[1] || 'jpg';
            const file = new File([blob], `image-cropped.${extension}`, {
              type: fileType.value,
              lastModified: Date.now(),
            });
            forms.picture = file;
          }
        },
        fileType.value,
        0.9,
      );
    }
  }
}

function openImageCropper() {
  showImageCropper.value = true;
  croppedImage.value = null;
  imageCrop.value = null;
}

const cv = ref();
const selectedFileName = ref<string>('');

const validateFile = (event: FileUploadSelectEvent) => {
  const file = event.files?.[0];
  if (!file) return;

  const allowedTypes = [
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  ];

  if (!allowedTypes.includes(file.type)) {
    selectedFileName.value = '';
    cv.value?.clear();
    forms.cv = null;
    return;
  }

  const maxSize = 2 * 1024 * 1024;
  if (file.size > maxSize) {
    selectedFileName.value = '';
    cv.value?.clear();
    forms.cv = null;
    return;
  }

  forms.cv = file;

  selectedFileName.value = `${file.name} (${(file.size / 1024).toFixed(1)} KB)`;
};

const submitForm = () => {
  formRef.value?.submit();
};

defineExpose({
  submitForm,
});

watch(
  userData,
  (newVal: ProfileForm) => {
    Object.assign(forms, newVal);
    previewUrl.value = typeof newVal.picture === 'string' ? newVal.picture : null;

    if (newVal.cv && typeof newVal.cv === 'string') {
      const fileName = newVal.cv.split('/').pop() || '';
      selectedFileName.value = fileName || 'Existing CV';
    } else if (!newVal.cv) {
      selectedFileName.value = '';
    }
  },
  { immediate: true },
);

watch(
  () => forms.birth_date,
  (newVal: string | number | Date | null) => {
    if (!newVal) {
      forms.age = 0;
      return;
    }

    const birthDate = new Date(newVal);
    const today = new Date();

    let age = today.getFullYear() - birthDate.getFullYear();
    const monthDiff = today.getMonth() - birthDate.getMonth();

    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
      age--;
    }

    forms.age = age;
  },
  { immediate: true },
);

watchEffect(async () => {
  if (!forms.province) {
    cities.value = [];
    return;
  }

  try {
    const data = await $fetch('/api/wilayah?type=regencies');

    if (Array.isArray(data)) {
      cities.value = (data as WilayahItem[])
        .filter((r) => r.province_code === forms.province)
        .map((r) => ({
          label: r.name,
          value: r.name,
        }));
    } else {
      console.error('Gagal memuat data kota:', data.error);
      cities.value = [];
    }
  } catch (err) {
    console.error('Gagal fetch data kota:', err);
    cities.value = [];
  }
});

watchEffect(async () => {
  try {
    const data = await $fetch('/api/wilayah?type=regencies');
    if (Array.isArray(data)) {
      placeOfBirth.value = data.map((r) => ({
        label: r.name,
        value: r.name,
      }));
    } else {
      console.error('Gagal memuat data kota:', data.error);
      placeOfBirth.value = [];
    }
  } catch (err) {
    console.error('Gagal fetch data kota:', err);
    placeOfBirth.value = [];
  }
});

onMounted(async () => {
  const data = await $fetch('/api/wilayah?type=provinces');
  if (Array.isArray(data)) {
    provinces.value = data.map((p) => ({
      label: p.name,
      value: p.code,
    }));

    const saved = localStorage.getItem('user');
    if (saved) {
      const user = JSON.parse(saved);
      if (user.province) {
        const match = provinces.value.find((p) => p.label === user.province);
        if (match) {
          forms.province = match.value;
        }
      }
      if (user.birth_place) {
        nextTick(() => {
          const matchCity = cities.value.find((c) => c.label === user.birth_place);
          if (matchCity) {
            forms.birth_place = matchCity.value;
          }
        });
      }
      if (user.birth_date) {
        forms.birth_date = user.birth_date;
      }
    }
  }
});
</script>

<template>
  <PForm
    ref="formRef"
    v-slot="$form"
    :initial-values="forms"
    :resolver="resolver"
    class="flex !w-full gap-4 sm:w-56"
    @submit="onFormSubmit"
  >
    <PFluid class="w-full">
      <div class="grid grid-cols-1 gap-5 md:grid-cols-3">
        <!-- Profile Picture -->
        <div class="flex w-full flex-col gap-2">
          <p class="text-[2.917vw] font-medium sm:text-sm">
            {{ $t('profile.personal_info.form.picture_label') }}
            <span class="text-red-500">*</span>
            <span class="text-line-300"> {{ $t('profile.personal_info.form.max_size') }}</span>
          </p>
          <PFileUpload
            id="picture"
            ref="fileupload"
            mode="advanced"
            name="picture"
            accept="image/*"
            class="hidden"
            auto
            pt:header:class="p-0 pt-5"
            :show-upload-button="false"
            :show-cancel-button="false"
            :max-file-size="2000000"
            @select="onFileSelect"
          >
            <template #content>
              <span class="block text-sm font-semibold">{{ $t('profile.personal_info.form.picture_hint') }}</span>
              <div class="flex items-center gap-2">
                <img
                  v-if="previewUrl"
                  :src="getImageUrl(previewUrl)"
                  alt="Preview"
                  class="h-[15vw] w-[15vw] border object-cover sm:h-24 sm:w-24"
                />
                <IconProfile v-if="!previewUrl" class="text-primary-500 h-24 w-24" />
                <div class="flex flex-col gap-2">
                  <PButton
                    :label="$t('profile.personal_info.form.choose_file')"
                    class="border-line-300 h-[7.5vw] w-[20vw] border px-1 py-2 !text-[2vw] text-black sm:!text-[14px] md:h-12 md:w-24"
                    severity="secondary"
                    @click="openImageCropper"
                  />
                  <p class="text-line-300 text-[2.5vw] sm:text-xs">
                    {{ $t('profile.personal_info.form.format_hint') }}
                  </p>
                </div>
              </div>
            </template>

            <template v-if="!previewUrl" #empty>
              <span class="text-[2.917vw] text-gray-500 sm:text-sm">{{
                $t('profile.personal_info.form.no_file')
              }}</span>
            </template>
          </PFileUpload>
          <PMessage v-if="$form.picture?.invalid" severity="error" size="small" variant="simple">
            {{ $form.picture.error?.message }}
          </PMessage>
        </div>

        <!-- Full Name -->
        <div class="flex w-full flex-col gap-2">
          <p class="text-[2.917vw] font-medium sm:text-sm">
            {{ $t('profile.personal_info.full_name') }} <span class="text-red-500">*</span>
          </p>
          <PInputText
            v-model="forms.full_name"
            name="full_name"
            type="text"
            class="h-[49px] text-[2.917vw] sm:text-sm"
            :placeholder="$t('profile.personal_info.form.full_name_placeholder')"
            fluid
          />
          <PMessage v-if="$form.full_name?.invalid" severity="error" size="small" variant="simple">
            {{ $form.full_name?.error?.message }}
          </PMessage>
        </div>

        <!-- Place of Birth -->
        <div class="flex w-full flex-col gap-2">
          <p class="text-[2.917vw] font-medium sm:text-sm">
            {{ $t('profile.personal_info.birth_place') }} <span class="text-red-500">*</span>
          </p>
          <PInputText
            v-model="forms.birth_place"
            name="birth_place"
            type="text"
            :placeholder="$t('profile.personal_info.form.birth_place_placeholder')"
            class="h-[49px] text-[2.917vw] sm:text-sm"
            fluid
          />
          <PMessage v-if="$form.birth_place?.invalid" severity="error" size="small" variant="simple">
            {{ $form.birth_place?.error?.message }}
          </PMessage>
        </div>

        <!-- Birth Date -->
        <div class="flex w-full flex-col gap-2">
          <p class="text-[2.917vw] font-medium sm:text-sm">
            {{ $t('profile.personal_info.birth_date') }} <span class="text-red-500">*</span>
          </p>
          <PDatePicker
            v-model="birthDateModel"
            class="w-full"
            input-class="rounded-xl py-3.5 text-[2.917vw] sm:text-sm placeholder:text-neutral-400"
            :placeholder="$t('profile.personal_info.form.birth_date_placeholder')"
            date-format="dd/mm/yy"
            show-icon
            fluid
            icon-display="input"
            :invalid="$form.birth_date?.invalid"
          />
          <PMessage v-if="$form.birth_date?.invalid" severity="error" size="small" variant="simple">
            {{ $form.birth_date?.error?.message }}
          </PMessage>
        </div>

        <!-- Age -->
        <div class="flex w-full flex-col gap-2">
          <p class="text-[2.917vw] font-medium sm:text-sm">
            {{ $t('profile.personal_info.age') }} <span class="text-red-500">*</span>
          </p>
          <PInputNumber
            v-model="forms.age"
            name="age"
            type="text"
            :placeholder="$t('profile.personal_info.form.age_placeholder')"
            :use-grouping="false"
            class="custom-age"
            disabled
            fluid
          />
          <PMessage v-if="$form.age?.invalid" severity="error" size="small" variant="simple">
            {{ $form.age?.error?.message }}
          </PMessage>
        </div>

        <!-- Gender -->
        <GlobalInputDropdown
          v-model="forms.gender"
          name="gender"
          :label="$t('profile.personal_info.gender')"
          :options="gender"
          required
          :invalid="$form.gender?.invalid"
          :error="$form?.gender?.error?.message || ''"
        />

        <!-- Phone Number -->
        <div class="flex w-full flex-col gap-2">
          <p class="text-[2.917vw] font-medium sm:text-sm">
            {{ $t('profile.personal_info.phone') }} <span class="text-red-500">*</span>
          </p>
          <GlobalInputPhoneInput
            v-model="forms.phone"
            name="phone"
            :placeholder="$t('profile.personal_info.form.phone_placeholder')"
            :invalid="$form.phone?.invalid"
            default-code="+62"
          />
          <PMessage v-if="$form.phone?.invalid" severity="error" size="small" variant="simple">
            {{ $form.phone?.error?.message }}
          </PMessage>
        </div>

        <!-- Email -->
        <div class="flex w-full flex-col gap-2">
          <p class="text-[2.917vw] font-medium sm:text-sm">
            {{ $t('profile.personal_info.email') }} <span class="text-red-500">*</span>
          </p>
          <PInputText
            v-model="forms.email"
            name="email"
            type="text"
            :placeholder="$t('profile.personal_info.form.email_placeholder')"
            class="h-[49px] rounded-[11px] text-[2.917vw] sm:text-sm"
            disabled
            fluid
          />
          <PMessage v-if="$form.email?.invalid" severity="error" size="small" variant="simple">
            {{ $form.email?.error?.message }}
          </PMessage>
        </div>

        <!-- Marital Status -->
        <GlobalInputDropdown
          v-model="forms.marital_status"
          name="marital_status"
          :label="$t('profile.personal_info.marital_status')"
          :options="maritalStatus"
          required
          :invalid="$form.marital_status?.invalid"
          :error="$form?.marital_status?.error?.message || ''"
        />

        <!-- Nationality -->
        <GlobalInputDropdown
          v-model="forms.nationality"
          name="nationality"
          :label="$t('profile.personal_info.nationality')"
          :options="nationalities"
          required
          :invalid="$form.nationality?.invalid"
          :error="$form?.nationality?.error?.message || ''"
        />

        <!-- Line ID -->
        <div class="flex w-full flex-col gap-2">
          <p class="text-[2.917vw] font-medium sm:text-sm">{{ $t('profile.personal_info.line_id') }}</p>
          <PInputText
            v-model="forms.line_id"
            name="line_id"
            type="text"
            :placeholder="$t('profile.personal_info.form.line_id_placeholder')"
            class="h-[49px] rounded-[11px] text-[2.917vw] sm:text-sm"
            fluid
          />
          <PMessage v-if="$form.line_id?.invalid" severity="error" size="small" variant="simple">
            {{ $form.line_id?.error?.message }}
          </PMessage>
        </div>

        <!-- Instagram -->
        <div class="flex w-full flex-col gap-2">
          <p class="text-[2.917vw] font-medium sm:text-sm">Instagram</p>
          <PInputText
            v-model="forms.instagram"
            name="instagram"
            type="text"
            :placeholder="$t('profile.personal_info.form.instagram_placeholder')"
            class="h-[49px] rounded-[11px] text-[2.917vw] sm:text-sm"
            fluid
          />
          <PMessage v-if="$form.instagram?.invalid" severity="error" size="small" variant="simple">
            {{ $form.instagram?.error?.message }}
          </PMessage>
        </div>

        <!-- Twitter -->
        <div class="flex w-full flex-col gap-2">
          <p class="text-[2.917vw] font-medium sm:text-sm">X(Twitter)</p>
          <PInputText
            v-model="forms.x"
            name="x"
            type="text"
            :placeholder="$t('profile.personal_info.form.x_placeholder')"
            class="h-[49px] rounded-[11px] text-[2.917vw] sm:text-sm"
            fluid
          />
          <PMessage v-if="$form.x?.invalid" severity="error" size="small" variant="simple">
            {{ $form.x?.error?.message }}
          </PMessage>
        </div>

        <!-- Facebook -->
        <div class="flex w-full flex-col gap-2">
          <p class="text-[2.917vw] font-medium sm:text-sm">Facebook</p>
          <PInputText
            v-model="forms.facebook"
            name="facebook"
            type="text"
            :placeholder="$t('profile.personal_info.form.facebook_placeholder')"
            class="h-[49px] rounded-[11px] text-[2.917vw] sm:text-sm"
            fluid
          />
          <PMessage v-if="$form.facebook?.invalid" severity="error" size="small" variant="simple">
            {{ $form.facebook?.error?.message }}
          </PMessage>
        </div>

        <!-- LinkedIn -->
        <div class="flex w-full flex-col gap-2">
          <p class="text-[2.917vw] font-medium sm:text-sm">LinkedIn</p>
          <PInputText
            v-model="forms.linkedin"
            name="linkedin"
            type="text"
            :placeholder="$t('profile.personal_info.form.linkedin_placeholder')"
            class="h-[49px] rounded-[11px] text-[2.917vw] sm:text-sm"
            fluid
          />
          <PMessage v-if="$form.linkedin?.invalid" severity="error" size="small" variant="simple">
            {{ $form.linkedin?.error?.message }}
          </PMessage>
        </div>

        <!-- Address -->
        <div class="col-span-full flex w-full flex-col gap-2">
          <p class="text-[2.917vw] font-medium sm:text-sm">
            {{ $t('profile.personal_info.address_title') }} <span class="text-red-500">*</span>
          </p>
          <PInputText
            v-model="forms.address"
            name="address"
            type="text"
            :placeholder="$t('profile.personal_info.form.address_placeholder')"
            class="h-[49px] rounded-[11px] text-[2.917vw] sm:text-sm"
            fluid
          />
          <PMessage v-if="$form.address?.invalid" severity="error" size="small" variant="simple">
            {{ $form.address?.error?.message }}
          </PMessage>
        </div>

        <!-- Province -->
        <GlobalInputDropdown
          v-model="forms.province"
          name="province"
          :label="$t('profile.personal_info.province')"
          :options="provinces"
          filter
          required
          :invalid="$form.province?.invalid"
          :error="$form?.province?.error?.message || ''"
        />

        <!-- City -->
        <GlobalInputDropdown
          v-model="forms.city"
          name="city"
          :label="$t('profile.personal_info.city')"
          :options="cities"
          :invalid="$form.city?.invalid"
          filter
          required
          :disabled="!forms.province"
          :error="$form?.city?.error?.message || ''"
        />

        <!-- Postal Code -->
        <div class="flex w-full flex-col gap-2">
          <p class="text-[2.917vw] font-medium sm:text-sm">
            {{ $t('profile.personal_info.postal_code') }} <span class="text-red-500">*</span>
          </p>
          <PInputText
            v-model="forms.postal_code"
            class="custom-age"
            name="postal_code"
            type="number"
            :placeholder="$t('profile.personal_info.form.postal_code_placeholder')"
            :use-grouping="false"
            fluid
          />
          <PMessage v-if="$form.postal_code?.invalid" severity="error" size="small" variant="simple">
            {{ $form.postal_code.error?.message }}
          </PMessage>
        </div>

        <!-- Self Description -->
        <div class="col-span-full flex w-full flex-col gap-2">
          <p class="text-[2.917vw] font-medium sm:text-sm">{{ $t('profile.personal_info.description') }}</p>
          <PTextarea
            v-model="forms.self_description"
            name="self_description"
            type="text"
            rows="5"
            auto-resize
            :placeholder="$t('profile.personal_info.form.description_placeholder')"
            class="h-[49px] rounded-[11px] text-[2.917vw] sm:text-sm"
            fluid
          />
          <PMessage v-if="$form.self_description?.invalid" severity="error" size="small" variant="simple">
            {{ $form.self_description?.error?.message }}
          </PMessage>
        </div>

        <!-- Upload CV -->
        <div class="col-span-full flex w-full flex-col gap-2">
          <p class="text-[2.917vw] font-medium sm:text-sm">{{ $t('profile.personal_info.cv_title') }}</p>

          <div
            class="border-line-300 flex h-[49px] cursor-pointer items-center justify-between rounded-xl border-1 p-2 px-6 transition hover:bg-neutral-50"
            :class="{ 'border-red-500': $form.cv?.invalid }"
            @click="cv?.choose()"
          >
            <div v-if="!selectedFileName" class="flex items-center gap-2">
              <span class="text-[2.917vw] font-medium sm:text-sm">{{
                $t('profile.personal_info.form.click_upload')
              }}</span>
              <span class="text-[2.917vw] text-gray-500 sm:text-sm">{{ $t('profile.personal_info.cv_title') }}</span>
            </div>

            <p v-else class="text-[2.917vw] text-gray-600 sm:text-xs">CV-{{ selectedFileName }}</p>

            <IconUpload class="text-primary-500 h-[4.167vw] w-[4.167vw] flex-shrink-0 sm:h-5 sm:w-5" />
          </div>

          <PFileUpload
            ref="cv"
            mode="basic"
            name="cv"
            :choose-label="$t('profile.personal_info.form.click_upload')"
            class="hidden"
            auto
            :show-upload-button="false"
            :show-cancel-button="false"
            accept=".pdf,.doc,.docx"
            :max-file-size="2 * 1024 * 1024"
            @select="validateFile"
          />

          <PMessage v-if="$form.cv?.invalid" severity="error" size="small" variant="simple">
            {{ $form.cv?.error?.message }}
          </PMessage>
        </div>
      </div>
    </PFluid>

    <!-- <PButton type="submit" severity="secondary" label="Submit" /> -->
  </PForm>

  <PDialog
    v-model:visible="showImageCropper"
    :header="$t('profile.personal_info.form.picture_label')"
    :style="{ width: '50rem' }"
    modal
    dismissable-mask
    class="max-w-[900px]"
    pt:title:class="font-bold sm:text-2xl text-xl"
    pt:mask:class="px-4"
    :pt="{
      root: {
        class:
          'max-md:!w-screen max-md:!h-screen max-md:!max-h-full max-md:!fixed max-md:!inset-0 max-md:!transform-none max-md:!m-0 max-md:!rounded-none',
      },
      mask: {
        class: 'max-md:!p-0',
      },
      content: {
        class: 'max-md:!flex-grow',
      },
    }"
  >
    <div v-if="!imageCrop" class="mt-8">
      <input ref="fileInput" type="file" accept="image/*" class="hidden" @change="onFileChange" />

      <button
        class="group hover:border-primary-300 hover:bg-primary-50/50 flex w-full flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-100 py-8 transition-all duration-200"
        @click="triggerSelect"
      >
        <div
          class="bg-primary-100 flex h-12 w-12 items-center justify-center rounded-full transition-transform group-hover:scale-110"
        >
          <svg class="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4" />
          </svg>
        </div>
      </button>
    </div>
    <div v-if="imageCrop" class="cropper-wrapper">
      <cropper
        ref="cropperRef"
        :src="imageCrop"
        :stencil-props="{
          handlers: {},
          movable: false,
          resizable: false,
          aspectRatio: 2 / 2.5,
        }"
        :resize-image="{
          adjustStencil: false,
        }"
        image-restriction="stencil"
      />
    </div>
    <div class="mt-4 flex justify-end gap-4">
      <PButton v-if="imageCrop" :label="$t('profile.education.modal.delete')" severity="danger" @click="removeImage" />
      <PButton label="Upload" @click="uploadImage" />
    </div>
  </PDialog>
</template>

<style scoped>
.cropper-wrapper {
  height: 50vh;
}
</style>
