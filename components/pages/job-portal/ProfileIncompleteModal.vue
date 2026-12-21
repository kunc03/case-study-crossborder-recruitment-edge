<script setup lang="ts">
import { useProfileCompletion } from '~/composables/useProfileCompletion';

interface Prop {
  visible: boolean;
  message?: string;
  missingFields?: string[];
}

const props = withDefaults(defineProps<Prop>(), {
  message: '',
  missingFields: () => [],
});
const emit = defineEmits(['update:visible']);

const { isComplete } = useProfileCompletion();

const fieldLabelMap: Record<string, string> = {
  picture: 'Foto Profil',
  full_name: 'Nama Lengkap',
  birth_date: 'Tanggal Lahir',
  phone: 'Nomor Telepon',
  gender: 'Jenis Kelamin',
  address: 'Alamat Domisili',
  province: 'Provinsi',
  city: 'Kota / Kabupaten',
  education: 'Minimal 1 Riwayat Pendidikan',
  cv_document: 'Dokumen CV (Generate CV atau Upload CV)',
};

const goToProfile = () => {
  emit('update:visible', false);
  navigateTo('/profile?edit=true');
};
</script>

<template>
  <PDialog
    :visible="visible"
    modal
    class="relative w-full max-w-[490px] border-none"
    pt:mask:class="px-10"
    @update:visible="emit('update:visible', $event)"
  >
    <template #container="{ closeCallback }">
      <div class="flex flex-col items-center px-8 py-9">
        <div class="mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-orange-50 text-orange-500">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="32"
            height="32"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
          >
            <circle cx="12" cy="12" r="10" />
            <line x1="12" y1="8" x2="12" y2="12" />
            <line x1="12" y1="16" x2="12.01" y2="16" />
          </svg>
        </div>

        <h3 class="mb-2 text-center text-xl font-bold text-gray-900">
          {{ $t('auth.profile_incomplete.modal_title') || 'Profil Belum Lengkap' }}
        </h3>

        <p class="mb-4 text-center text-xs leading-relaxed text-gray-500">
          {{
            message ||
            $t('auth.profile_incomplete.modal_message') ||
            'Silakan lengkapi bagian profil dan CV berikut sebelum melamar:'
          }}
        </p>

        <!-- Daftar Bagian yang Belum Lengkap -->
        <div
          v-if="missingFields && missingFields.length > 0"
          class="mb-6 w-full rounded-xl border border-orange-200/80 bg-orange-50/60 p-4"
        >
          <p class="mb-2 text-xs font-bold tracking-wider text-orange-900 uppercase">Wajib Dilengkapi:</p>
          <ul class="space-y-1.5 text-xs text-orange-800">
            <li v-for="field in missingFields" :key="field" class="flex items-center gap-2">
              <svg class="h-3.5 w-3.5 shrink-0 text-orange-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  stroke-width="2.5"
                  d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
                />
              </svg>
              <span>{{ fieldLabelMap[field] || field }}</span>
            </li>
          </ul>
        </div>

        <div class="flex w-full flex-col gap-3">
          <PButton
            :label="$t('auth.profile_incomplete.button') || 'Lengkapi Sekarang'"
            class="bg-primary-500 hover:bg-primary-600 w-full rounded-xl py-3 font-semibold text-white transition-colors"
            @click="goToProfile"
          />
          <PButton
            label="Cancel"
            class="w-full py-2 text-sm font-medium text-gray-500 hover:text-gray-700"
            link
            @click="closeCallback"
          />
        </div>
      </div>
    </template>
  </PDialog>
</template>

<style scoped>
:deep(.p-dialog-header) {
  display: none;
}
</style>
