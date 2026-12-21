<script setup lang="ts">
import { ref, onMounted } from 'vue';
import type { JobApplication, MasterBankAccount } from '~/types/jobApplication';
import { JobApplicationService } from '~/services/jobApplication';
import { useAuthStore } from '~/stores/auth';
import { storeToRefs } from 'pinia';

const props = defineProps<{
  application: JobApplication;
}>();

const emit = defineEmits<{
  'refresh-application': [];
}>();

const { t } = useI18n();
const authStore = useAuthStore();
const { user } = storeToRefs(authStore);

const bankAccounts = ref<MasterBankAccount[]>([]);
const isLoadingBanks = ref(true);

const selectedFile = ref<File | null>(null);
const fileInputRef = ref<HTMLInputElement | null>(null);
const submitting = ref(false);
const errorMessage = ref<string | null>(null);
const copiedBankId = ref<string | null>(null);

const getService = () => new JobApplicationService();

// Local application state for instant UI update upon upload
const localApplication = ref<JobApplication>({ ...props.application });

watch(
  () => props.application,
  (newVal) => {
    if (newVal) {
      localApplication.value = { ...newVal };
    }
  },
  { deep: true },
);

onMounted(async () => {
  try {
    const banks = await getService().getMasterBankAccounts();
    bankAccounts.value = banks;
  } catch (err) {
    console.error('Failed to load bank accounts:', err);
  } finally {
    isLoadingBanks.value = false;
  }
});

const formatCurrency = (amount: number, currency: string) => {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: currency || 'IDR',
    minimumFractionDigits: 0,
  }).format(amount);
};

const copyToClipboard = (text: string, id: string) => {
  navigator.clipboard.writeText(text);
  copiedBankId.value = id;
  setTimeout(() => {
    copiedBankId.value = null;
  }, 2000);
};

const handleFileSelect = (event: Event) => {
  errorMessage.value = null;
  const target = event.target as HTMLInputElement;
  if (target.files && target.files.length > 0) {
    const file = target.files[0];
    // Validation: Max 5MB
    if (file.size > 5 * 1024 * 1024) {
      errorMessage.value = 'Ukuran file maksimum adalah 5MB';
      return;
    }
    // Validation: Type image or pdf
    const validTypes = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];
    if (!validTypes.includes(file.type)) {
      errorMessage.value = 'Format file harus berupa JPG, PNG, WEBP, atau PDF';
      return;
    }
    selectedFile.value = file;
  }
};

const triggerFileInput = () => {
  fileInputRef.value?.click();
};

const handleSubmitProof = async () => {
  if (!selectedFile.value || !user.value?.id || !localApplication.value.id || submitting.value) return;

  submitting.value = true;
  errorMessage.value = null;

  try {
    const { proofUrl } = await getService().uploadPaymentProof({
      applicationId: localApplication.value.id,
      userId: user.value.id as string,
      proofFile: selectedFile.value,
    });

    localApplication.value.payment_status = 'pending_verification';
    localApplication.value.payment_proof_url = proofUrl;
    localApplication.value.payment_rejection_note = null;
    selectedFile.value = null;
    emit('refresh-application');
  } catch (err: unknown) {
    console.error('Failed to upload proof:', err);
    errorMessage.value = err instanceof Error ? err.message : 'Gagal mengunggah bukti pembayaran. Silakan coba lagi.';
  } finally {
    submitting.value = false;
  }
};
</script>

<template>
  <div class="container mx-auto max-w-[700px] px-0 pb-8 sm:px-4">
    <!-- Case 1: No payment plan assigned yet -->
    <div
      v-if="!localApplication.payment_plan_id"
      class="rounded-2xl border border-gray-100 bg-white p-8 text-center shadow-sm"
    >
      <div class="mx-auto mb-4 flex h-20 w-20 items-center justify-center rounded-full bg-blue-50">
        <svg class="h-10 w-10 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path
            stroke-linecap="round"
            stroke-linejoin="round"
            stroke-width="1.5"
            d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
          />
        </svg>
      </div>
      <h3 class="mb-2 text-xl font-semibold text-gray-900">{{ t('apply_job.offer_price.waiting_admin_title') }}</h3>
      <p class="mx-auto max-w-md text-sm leading-relaxed text-gray-500">
        {{ t('apply_job.offer_price.waiting_admin_description') }}
      </p>
    </div>

    <!-- Case 2: Payment plan assigned -->
    <div v-else class="space-y-6">
      <!-- 1. Detail Tagihan -->
      <div class="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm sm:p-8">
        <div class="mb-5 flex items-center gap-3">
          <div class="bg-primary-50 text-primary-600 flex h-10 w-10 items-center justify-center rounded-xl">
            <svg class="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2"
                d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01"
              />
            </svg>
          </div>
          <h3 class="text-xl font-bold text-gray-900">{{ t('apply_job.offer_price.payment_plan_details') }}</h3>
        </div>

        <div class="space-y-3 rounded-xl border border-gray-100 bg-gray-50/60 p-5">
          <div class="flex flex-col justify-between gap-1 sm:flex-row sm:items-center">
            <span class="text-sm font-medium text-gray-500">{{ t('apply_job.offer_price.plan_name') }}</span>
            <span class="text-sm font-bold text-gray-900">{{
              localApplication.payment_plans?.name || 'Paket Program'
            }}</span>
          </div>

          <div v-if="localApplication.payment_plans?.description" class="border-t border-gray-200/60 pt-3">
            <p class="text-xs leading-relaxed text-gray-600 italic">
              {{ localApplication.payment_plans.description }}
            </p>
          </div>

          <div class="flex items-center justify-between border-t border-gray-200/60 pt-3">
            <span class="text-sm font-bold text-gray-900">{{ t('apply_job.offer_price.amount') }}</span>
            <span class="text-primary-600 text-2xl font-black">
              {{
                formatCurrency(
                  localApplication.payment_plans?.amount || 0,
                  localApplication.payment_plans?.currency || 'IDR',
                )
              }}
            </span>
          </div>
        </div>
      </div>

      <!-- 2. Informasi Rekening Bank Tujuan -->
      <div class="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm sm:p-8">
        <div class="mb-4">
          <h4 class="flex items-center gap-2 text-base font-bold text-gray-900">
            <i class="bi bi-bank text-primary-600"></i>
            {{ t('apply_job.offer_price.bank_transfer_info') }}
          </h4>
          <p class="mt-1 text-xs text-gray-500">
            {{ t('apply_job.offer_price.bank_transfer_desc') }}
          </p>
        </div>

        <div v-if="isLoadingBanks" class="py-6 text-center text-xs text-gray-400">Memuat rekening bank...</div>

        <div v-else-if="bankAccounts.length === 0" class="rounded-xl bg-amber-50 p-4 py-4 text-xs text-amber-600">
          Rekening bank belum diatur oleh admin. Silakan hubungi customer service.
        </div>

        <div v-else class="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div
            v-for="bank in bankAccounts"
            :key="bank.id"
            class="hover:border-primary-300 rounded-xl border border-gray-200 bg-gray-50/50 p-4 transition-all"
          >
            <div class="mb-2 flex items-center justify-between">
              <span class="text-primary-700 bg-primary-50 rounded-md px-2.5 py-0.5 text-xs font-bold uppercase">
                {{ bank.bank_name }}
              </span>
              <span v-if="bank.branch_name" class="text-[10px] text-gray-400">
                {{ bank.branch_name }}
              </span>
            </div>
            <div class="mt-2">
              <p class="text-[10px] font-semibold text-gray-400 uppercase">
                {{ t('apply_job.offer_price.account_number') }}
              </p>
              <div class="mt-0.5 flex items-center justify-between gap-2">
                <span class="font-mono text-base font-extrabold tracking-wider text-gray-900">
                  {{ bank.account_number }}
                </span>
                <button
                  type="button"
                  class="rounded border border-gray-200 bg-white px-2 py-1 text-xs font-medium text-gray-600 transition-colors hover:bg-gray-100"
                  @click="copyToClipboard(bank.account_number, bank.id)"
                >
                  <span v-if="copiedBankId === bank.id" class="font-bold text-emerald-600">{{
                    t('apply_job.offer_price.copied')
                  }}</span>
                  <span v-else>{{ t('apply_job.offer_price.copy_number') }}</span>
                </button>
              </div>
            </div>
            <div class="mt-2 border-t border-gray-100 pt-2">
              <p class="text-[10px] font-semibold text-gray-400 uppercase">
                {{ t('apply_job.offer_price.account_holder') }}
              </p>
              <p class="text-xs font-bold text-gray-800">{{ bank.account_holder }}</p>
            </div>
          </div>
        </div>
      </div>

      <!-- 3. Status Verifikasi / Form Upload Bukti -->
      <!-- Case 2A: Bukti Sedang Diverifikasi -->
      <div
        v-if="localApplication.payment_status === 'pending_verification' && !selectedFile"
        class="rounded-2xl border border-amber-200 bg-amber-50/80 p-6 text-center shadow-sm sm:p-8"
      >
        <div class="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-amber-100 text-amber-600">
          <svg class="h-8 w-8 animate-pulse" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="2"
              d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
            />
          </svg>
        </div>
        <h4 class="mb-1 text-lg font-bold text-amber-900">
          {{ t('apply_job.offer_price.pending_verification_title') }}
        </h4>
        <p class="mx-auto max-w-md text-xs leading-relaxed text-amber-700">
          {{ t('apply_job.offer_price.pending_verification_desc') }}
        </p>

        <div class="mt-6 flex flex-wrap items-center justify-center gap-3">
          <a
            v-if="localApplication.payment_proof_url"
            :href="
              localApplication.payment_proof_url.startsWith('http')
                ? localApplication.payment_proof_url
                : `/api/storage/v1/object/public/${localApplication.payment_proof_url}`
            "
            target="_blank"
            class="inline-flex items-center gap-1.5 rounded-xl border border-amber-200 bg-white px-4 py-2 text-xs font-semibold text-amber-900 shadow-xs transition-colors hover:bg-amber-50"
          >
            <i class="bi bi-eye"></i>
            {{ t('apply_job.offer_price.view_uploaded_proof') }}
          </a>
          <button
            type="button"
            class="inline-flex items-center gap-1.5 rounded-xl border border-gray-200 bg-white px-4 py-2 text-xs font-semibold text-gray-700 shadow-xs transition-colors hover:bg-gray-50"
            @click="triggerFileInput"
          >
            <i class="bi bi-arrow-repeat"></i>
            {{ t('apply_job.offer_price.reupload_proof') }}
          </button>
        </div>
      </div>

      <!-- Case 2B: Bukti Ditolak Admin (Rejection Note) -->
      <div
        v-else-if="localApplication.payment_status === 'rejected'"
        class="rounded-2xl border border-red-200 bg-red-50 p-6 shadow-sm sm:p-8"
      >
        <div class="flex items-start gap-4">
          <div class="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-red-100 text-red-600">
            <i class="bi bi-x-circle-fill text-2xl"></i>
          </div>
          <div>
            <h4 class="text-base font-bold text-red-900">
              {{ t('apply_job.offer_price.rejected_title') }}
            </h4>
            <p
              v-if="localApplication.payment_rejection_note"
              class="mt-1 rounded-lg border border-red-200/50 bg-white/70 p-3 text-xs text-red-700"
            >
              <span class="font-bold">{{ t('apply_job.offer_price.rejection_reason') }}</span>
              {{ localApplication.payment_rejection_note }}
            </p>
            <p class="mt-2 text-xs text-red-600">
              Silakan lakukan transfer ulang atau unggah bukti transfer yang valid di bawah ini.
            </p>
          </div>
        </div>
      </div>

      <!-- Case 2C: Form Upload Bukti Pembayaran (Belum upload atau ingin unggah ulang) -->
      <div
        v-if="localApplication.payment_status !== 'pending_verification' || selectedFile"
        class="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm sm:p-8"
      >
        <div class="mb-4">
          <h4 class="flex items-center gap-2 text-base font-bold text-gray-900">
            <i class="bi bi-file-earmark-arrow-up text-primary-600"></i>
            {{ t('apply_job.offer_price.upload_proof') }}
          </h4>
          <p class="mt-0.5 text-xs text-gray-500">
            {{ t('apply_job.offer_price.upload_proof_desc') }}
          </p>
        </div>

        <input
          ref="fileInputRef"
          type="file"
          accept="image/jpeg,image/png,image/webp,application/pdf"
          class="hidden"
          @change="handleFileSelect"
        />

        <!-- Dropzone / File Selector Area -->
        <div
          class="group hover:border-primary-400 hover:bg-primary-50/10 cursor-pointer rounded-2xl border-2 border-dashed border-gray-200 bg-gray-50/50 p-8 text-center transition-all"
          @click="triggerFileInput"
        >
          <div v-if="!selectedFile" class="space-y-2">
            <div
              class="bg-primary-100/60 text-primary-600 mx-auto flex h-12 w-12 items-center justify-center rounded-full transition-transform group-hover:scale-105"
            >
              <i class="bi bi-cloud-arrow-up text-2xl"></i>
            </div>
            <p class="text-sm font-bold text-gray-800">
              {{ t('apply_job.offer_price.click_to_upload') }}
            </p>
            <p class="text-xs text-gray-400">
              {{ t('apply_job.offer_price.drag_or_browse') }}
            </p>
          </div>

          <div v-else class="border-primary-200 flex items-center justify-between rounded-xl border bg-white p-3">
            <div class="flex min-w-0 items-center gap-3 text-left">
              <div
                class="bg-primary-50 text-primary-600 flex h-10 w-10 shrink-0 items-center justify-center rounded-lg"
              >
                <i
                  :class="selectedFile.type.includes('pdf') ? 'bi bi-file-earmark-pdf' : 'bi bi-file-earmark-image'"
                  class="text-xl"
                ></i>
              </div>
              <div class="min-w-0">
                <p class="truncate text-xs font-bold text-gray-900">{{ selectedFile.name }}</p>
                <p class="text-[10px] text-gray-400">{{ (selectedFile.size / 1024 / 1024).toFixed(2) }} MB</p>
              </div>
            </div>
            <button
              type="button"
              class="p-1.5 text-gray-400 transition-colors hover:text-red-500"
              @click.stop="selectedFile = null"
            >
              <i class="bi bi-x-lg text-sm"></i>
            </button>
          </div>
        </div>

        <p v-if="errorMessage" class="mt-2 text-xs font-medium text-red-600">
          {{ errorMessage }}
        </p>

        <!-- Submit Button -->
        <button
          type="button"
          :disabled="!selectedFile || submitting"
          class="bg-primary-600 hover:bg-primary-700 shadow-primary-600/20 mt-6 flex w-full items-center justify-center gap-2 rounded-xl px-6 py-3.5 text-sm font-bold text-white shadow-lg transition-all disabled:cursor-not-allowed disabled:grayscale-[0.5]"
          @click="handleSubmitProof"
        >
          <svg v-if="submitting" class="h-4 w-4 animate-spin" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <circle class="opacity-25" cx="12" cy="12" r="10" stroke-width="4" />
            <path
              class="opacity-75"
              fill="currentColor"
              d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
            />
          </svg>
          <span>{{
            submitting ? t('apply_job.offer_price.submitting') : t('apply_job.offer_price.submit_proof')
          }}</span>
        </button>
      </div>
    </div>
  </div>
</template>
