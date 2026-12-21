<script setup lang="ts">
import { yupResolver } from '@primevue/forms/resolvers/yup';
import * as yup from 'yup';
import type { FormSubmitEvent } from '@primevue/forms/form';
import { format } from 'date-fns';
import { useAuthStore } from '~/stores/auth';
import { useSupabase } from '~/composables/useSupabase';

const props = defineProps<{
  profileId: string;
  currentVisa?: string | null;
  visible: boolean;
}>();

const emit = defineEmits(['update:visible', 'saved']);

const toast = useToast();
const { t } = useI18n();
const authStore = useAuthStore();
const supabase = useSupabase();

const loading = ref(false);

const forms = reactive({
  new_visa_file: null as File | null,
  new_expiry_date: null as Date | null,
});

const resolver = computed(() =>
  yupResolver(
    yup.object().shape({
      new_visa_file: yup.mixed().required(t('profile.visa.form.file_required') || 'New Visa Document is required'),
      new_expiry_date: yup.date().required(t('profile.visa.form.date_required') || 'New Expiry Date is required'),
    }),
  ),
);

const onFileSelect = (event: { files?: File[]; originalEvent?: { target?: HTMLInputElement } }) => {
  const file = event.files?.[0];
  if (!file) return;

  const allowedTypes = ['application/pdf', 'image/jpeg', 'image/png'];

  if (!allowedTypes.includes(file.type)) {
    toast.add({
      severity: 'error',
      summary: 'Error',
      detail: 'Invalid file type. Only PDF, JPG, and PNG are allowed.',
      life: 3000,
    });
    if (event.originalEvent?.target) {
      event.originalEvent.target.value = '';
    }
    forms.new_visa_file = null;
    return;
  }

  const maxSize = 2 * 1024 * 1024; // 2MB
  if (file.size > maxSize) {
    toast.add({ severity: 'error', summary: 'Error', detail: 'File too large. Max 2MB allowed.', life: 3000 });
    if (event.originalEvent?.target) {
      event.originalEvent.target.value = '';
    }
    forms.new_visa_file = null;
    return;
  }

  forms.new_visa_file = file;
};

const onFormSubmit = async ({ valid }: FormSubmitEvent) => {
  if (!valid) return;
  if (!forms.new_visa_file || !forms.new_expiry_date) return;

  try {
    loading.value = true;

    // Upload file
    const file = forms.new_visa_file;
    const fileExt = file.name.split('.').pop();
    const filePath = `accounts/${props.profileId}/visa_renewals/${crypto.randomUUID()}.${fileExt}`;

    const { data: uploadData, error: uploadError } = await supabase.storage.from('Uploads').upload(filePath, file, {
      cacheControl: '3600',
      upsert: true,
    });

    if (uploadError) throw uploadError;

    // Get current profile info
    const { data: profileData } = await supabase
      .from('profiles')
      .select('visa_file, visa_expiry_date')
      .eq('id', props.profileId)
      .single();

    const isFirstTimeVisa = !profileData?.visa_file && !profileData?.visa_expiry_date;
    const formattedDate = format(forms.new_expiry_date, 'yyyy-MM-dd');

    if (isFirstTimeVisa) {
      const now = new Date();
      const expiry = forms.new_expiry_date;
      const daysUntilExpiry = Math.ceil((expiry.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));

      let newStatus = 'Valid';
      if (daysUntilExpiry <= 0) {
        newStatus = 'Expired';
      } else if (daysUntilExpiry <= 30) {
        newStatus = 'Expiring Soon';
      }

      const { error: updateError } = await supabase
        .from('profiles')
        .update({
          visa_file: uploadData.path,
          visa_expiry_date: formattedDate,
          visa_status: newStatus,
        })
        .eq('id', props.profileId);

      if (updateError) throw updateError;
    } else {
      const { error: insertError } = await supabase.from('visa_renewals').insert({
        user_id: props.profileId,
        old_visa_file: profileData?.visa_file || null,
        new_visa_file: uploadData.path,
        old_expiry_date: profileData?.visa_expiry_date || null,
        new_expiry_date: formattedDate,
        status: 'pending',
      });

      if (insertError) throw insertError;
    }

    toast.add({
      severity: 'success',
      summary: 'Success',
      detail: isFirstTimeVisa
        ? t('profile.visa.form.success_add') || 'Visa added successfully'
        : t('profile.visa.form.success') || 'Visa renewal submitted for approval',
      life: 3000,
    });

    emit('saved');
  } catch (error: unknown) {
    const err = error as Error;
    console.error('Failed to renew visa:', err);
    toast.add({
      severity: 'error',
      summary: 'Error',
      detail: err.message || 'Failed to submit visa renewal',
      life: 3000,
    });
  } finally {
    loading.value = false;
  }
};
</script>

<template>
  <PForm v-slot="$form" :initial-values="forms" :resolver="resolver" class="flex flex-col gap-6" @submit="onFormSubmit">
    <!-- New Visa File -->
    <div class="flex flex-col gap-2">
      <p class="font-medium sm:text-sm">
        {{ $t('profile.visa.form.new_document') || 'New Visa Document' }} <span class="text-red-500">*</span>
      </p>
      <PFileUpload
        id="new_visa_file"
        name="new_visa_file"
        mode="basic"
        accept="application/pdf,image/*"
        :max-file-size="2000000"
        :auto="false"
        :choose-label="$t('profile.visa.form.choose_file') || 'Choose File'"
        @select="onFileSelect"
      />
      <small v-if="forms.new_visa_file" class="text-neutral-500">{{ forms.new_visa_file.name }}</small>
      <PMessage v-if="$form.new_visa_file?.invalid" severity="error" size="small" variant="simple">
        {{ $form.new_visa_file.error?.message }}
      </PMessage>
    </div>

    <!-- New Expiry Date -->
    <div class="flex flex-col gap-2">
      <p class="font-medium sm:text-sm">
        {{ $t('profile.visa.form.new_expiry_date') || 'New Expiry Date' }} <span class="text-red-500">*</span>
      </p>
      <PDatePicker
        v-model="forms.new_expiry_date"
        class="w-full"
        input-class="rounded-xl py-3.5 sm:text-sm placeholder:text-neutral-400"
        :placeholder="$t('profile.visa.form.date_placeholder') || 'Select expiry date'"
        date-format="dd/mm/yy"
        show-icon
        fluid
        icon-display="input"
        :invalid="$form.new_expiry_date?.invalid"
      />
      <PMessage v-if="$form.new_expiry_date?.invalid" severity="error" size="small" variant="simple">
        {{ $form.new_expiry_date.error?.message }}
      </PMessage>
    </div>

    <div class="mt-4 flex justify-end gap-3">
      <PButton
        :label="$t('common.cancel') || 'Cancel'"
        severity="secondary"
        variant="text"
        :disabled="loading"
        @click="emit('update:visible', false)"
      />
      <PButton type="submit" :label="$t('common.submit') || 'Submit'" :loading="loading" />
    </div>
  </PForm>
</template>
