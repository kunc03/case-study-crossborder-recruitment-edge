<script setup lang="ts">
import { useAuthStore } from '~/stores/auth';
import type { ProfileForm } from '~/stores/profile';
import { getImageUrl, useSupabase } from '~/composables/useSupabase';
import { usePermission } from '~/composables/usePermission';

const authStore = useAuthStore();
const userData = computed(
  () => authStore.user as { id?: string; visa_file?: string; visa_status?: string; visa_expiry_date?: string } | null,
);
const isVisaEmpty = computed(() => {
  const hasNoFile = !userData.value?.visa_file;
  const hasNoExpiry = !userData.value?.visa_expiry_date;
  const hasNoStatus = !userData.value?.visa_status || userData.value?.visa_status === 'Valid';
  return hasNoFile && hasNoExpiry && hasNoStatus;
});
const { t } = useI18n();
const { loading: authLoading } = storeToRefs(authStore);
const toast = useToast();
const { can } = usePermission();

const showRenewModal = ref(false);

const downloadVisa = async () => {
  const visaPath = userData.value?.visa_file;
  if (!visaPath || typeof visaPath !== 'string') return;

  try {
    const supabase = useSupabase();
    const { data } = supabase.storage.from('Uploads').getPublicUrl(visaPath);

    if (!data?.publicUrl) {
      console.error('Error getting Visa URL');
      toast.add({
        severity: 'error',
        summary: 'Error',
        detail: 'Failed to download Visa',
        life: 3000,
      });
      return;
    }

    const response = await fetch(data.publicUrl);
    if (!response.ok) {
      throw new Error('Failed to fetch Visa file');
    }

    const blob = await response.blob();
    const blobUrl = window.URL.createObjectURL(blob);
    const fileName = (visaPath as string).split('/').pop() || 'visa.pdf';

    const link = document.createElement('a');
    link.href = blobUrl;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    window.URL.revokeObjectURL(blobUrl);
  } catch (error) {
    console.error('Error downloading Visa:', error);
    toast.add({
      severity: 'error',
      summary: 'Error',
      detail: 'Failed to download Visa',
      life: 3000,
    });
  }
};

const supabase = useSupabase();
const pendingRenewal = ref<Record<string, unknown> | null>(null);

const fetchPendingRenewal = async () => {
  if (!userData.value?.id) return;
  try {
    const { data, error } = await supabase
      .from('visa_renewals')
      .select('*')
      .eq('user_id', userData.value.id)
      .eq('status', 'pending')
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error) throw error;
    pendingRenewal.value = data;
  } catch (err) {
    console.error('Failed to fetch pending visa renewal:', err);
  }
};

watch(
  () => userData.value?.id,
  (newId) => {
    if (newId) {
      fetchPendingRenewal();
    }
  },
  { immediate: true },
);

const handleRenewVisa = () => {
  showRenewModal.value = true;
};
</script>

<template>
  <PCard class="p-5">
    <template #title>
      <div v-if="authLoading.getProfile" class="flex items-center justify-between border-b pb-8">
        <PSkeleton width="12rem" height="2rem" />
      </div>
      <div v-else class="border-line-300 flex items-center justify-between border-b pb-8 font-bold">
        <p class="text-[4vw] sm:text-2xl">{{ $t('profile.visa.title') || 'Visa Information' }}</p>
        <template v-if="can('users_edit')">
          <PButton
            :label="
              isVisaEmpty
                ? $t('profile.visa.add_button') || 'Add Visa'
                : $t('profile.visa.renew_button') || 'Renew Visa'
            "
            class="h-[7.5vw] w-auto px-4 !text-[2vw] sm:!text-[14px] md:h-12"
            @click="handleRenewVisa"
          />
        </template>
      </div>
    </template>
    <template #content>
      <div v-if="authLoading.getProfile" class="flex flex-col gap-10 pt-5 md:flex-row">
        <div class="flex w-full flex-col">
          <div class="grid grid-cols-1 gap-[3.125vw] md:grid-cols-3 md:gap-5">
            <div v-for="i in 3" :key="i" class="flex flex-col gap-2">
              <PSkeleton width="5rem" height="1rem" />
              <PSkeleton width="8rem" height="1.25rem" />
            </div>
          </div>
        </div>
      </div>
      <div v-else class="flex flex-col gap-10 pt-5 md:flex-row">
        <div class="flex w-full min-w-0 flex-col">
          <!-- Alert if Visa Renewal is Pending -->
          <div
            v-if="pendingRenewal"
            class="mb-6 flex items-center gap-3 rounded-xl border border-blue-500 bg-blue-50 p-4 text-blue-700"
          >
            <svg class="h-6 w-6 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2"
                d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
              />
            </svg>
            <div>
              <p class="font-bold">
                {{ $t('profile.visa.alert_pending_title') || 'Visa Renewal Under Review' }}
              </p>
              <p class="text-sm">
                {{
                  $t('profile.visa.alert_pending_desc') ||
                  'Your new visa document and expiry date are currently being reviewed by our team.'
                }}
              </p>
            </div>
          </div>

          <!-- Alert if Visa is Expiring Soon or Expired -->
          <div
            v-if="userData?.visa_status === 'Expiring Soon' || userData?.visa_status === 'Expired'"
            class="mb-6 flex items-center gap-3 rounded-xl border p-4"
            :class="
              userData?.visa_status === 'Expired'
                ? 'border-red-500 bg-red-50 text-red-700'
                : 'border-amber-500 bg-amber-50 text-amber-700'
            "
          >
            <svg class="h-6 w-6 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2"
                d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
              />
            </svg>
            <div>
              <p class="font-bold">
                {{
                  userData?.visa_status === 'Expired'
                    ? $t('profile.visa.alert_expired_title') || 'Visa Expired'
                    : $t('profile.visa.alert_expiring_title') || 'Visa Expiring Soon'
                }}
              </p>
              <p class="text-sm">
                {{
                  userData?.visa_status === 'Expired'
                    ? $t('profile.visa.alert_expired_desc') || 'Your visa has expired. Please renew it immediately.'
                    : $t('profile.visa.alert_expiring_desc') ||
                      'Your visa will expire within 30 days. Please prepare for renewal.'
                }}
              </p>
            </div>
          </div>

          <div class="flex w-full flex-col gap-[3.125vw] md:grid md:grid-cols-3 md:gap-5">
            <div class="mb-0 flex flex-row gap-1 md:mb-5 md:flex-col md:gap-2">
              <p class="w-1/2 min-w-[28.906vw] text-[2.188vw] text-neutral-400 md:min-w-[185px] md:text-sm">
                {{ $t('profile.visa.status') || 'Visa Status' }}
              </p>
              <p
                class="text-[2.188vw] font-semibold break-words md:text-sm"
                :class="{
                  'text-green-600': userData?.visa_status === 'Valid',
                  'text-amber-600': userData?.visa_status === 'Expiring Soon',
                  'text-red-600': userData?.visa_status === 'Expired',
                }"
              >
                {{ isVisaEmpty ? '-' : userData?.visa_status || '-' }}
              </p>
            </div>
            <div class="mb-0 flex flex-row gap-1 md:mb-5 md:flex-col md:gap-2">
              <p class="w-1/2 min-w-[28.906vw] text-[2.188vw] text-neutral-400 md:min-w-[185px] md:text-sm">
                {{ $t('profile.visa.expiry_date') || 'Expiry Date' }}
              </p>
              <p class="text-[2.188vw] font-semibold break-words md:text-sm">
                {{ userData?.visa_expiry_date || '-' }}
              </p>
            </div>
            <div class="mb-0 flex flex-row gap-1 md:mb-5 md:flex-col md:gap-2">
              <p class="w-1/2 min-w-[28.906vw] text-[2.188vw] text-neutral-400 md:min-w-[185px] md:text-sm">
                {{ $t('profile.visa.document') || 'Visa Document' }}
              </p>
              <div v-if="userData?.visa_file" class="mt-1 flex min-w-0 items-center gap-2">
                <button
                  type="button"
                  class="bg-primary-50 text-primary-600 hover:bg-primary-100 flex items-center gap-2 rounded-lg px-3 py-1.5 text-sm font-medium transition"
                  @click="downloadVisa"
                >
                  <IconDownload class="h-4 w-4" />
                  {{ $t('profile.visa.download') || 'Download' }}
                </button>
              </div>
              <p v-else class="text-[2.188vw] font-semibold break-words md:text-sm">-</p>
            </div>
          </div>
        </div>
      </div>
    </template>
  </PCard>

  <!-- Renew/Add Visa Modal -->
  <PDialog
    v-model:visible="showRenewModal"
    modal
    :header="isVisaEmpty ? $t('profile.visa.add_title') || 'Add Visa' : $t('profile.visa.renew_title') || 'Renew Visa'"
    class="w-full max-w-[600px]"
    pt:title:class="font-bold sm:text-2xl text-xl"
    pt:mask:class="px-4"
  >
    <PagesProfileFormRenewVisa
      v-if="userData?.id"
      v-model:visible="showRenewModal"
      :profile-id="userData.id"
      :current-visa="userData?.visa_file"
      @saved="
        () => {
          authStore.getProfile();
          fetchPendingRenewal();
          showRenewModal = false;
        }
      "
    />
  </PDialog>
</template>
