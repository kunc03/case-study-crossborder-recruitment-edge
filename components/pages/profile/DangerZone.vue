<script setup lang="ts">
import { format } from 'date-fns';

/**
 * Web-native entry point for account deletion, mirroring the red "Delete
 * Account" row the mobile app puts above Logout in its Profile menu.
 *
 * On success the user is signed out, same as the /delete-account page does for
 * the mobile handoff: the account is scheduled for deletion, so leaving an
 * authenticated session alive would let them keep using an account they just
 * asked to destroy. The scheduled date is shown in the modal FIRST -- signing
 * out immediately would wipe the one screen telling them how long they have to
 * change their mind.
 */
const toast = useToast();
const { t } = useI18n();
const authStore = useAuthStore();
const { requestDeletion } = useAccountDeletion();

const showModal = ref(false);
const loading = ref(false);
const scheduledDate = ref('');

const handleConfirm = async () => {
  if (loading.value) return;
  loading.value = true;

  const { scheduledAt, errorKey } = await requestDeletion();
  loading.value = false;

  if (errorKey) {
    showModal.value = false;
    toast.add({
      severity: 'error',
      summary: t('delete_account.invalid_action'),
      detail: t(errorKey),
      life: 5000,
    });
    return;
  }

  // Switches the modal to its success state and locks it: the only way out is
  // the sign-out below.
  scheduledDate.value = scheduledAt ? format(scheduledAt, 'PPP') : '';
};

/** Full teardown -- clears cookies, user, role, job store, then navigates to '/'. */
const handleDone = async () => {
  if (loading.value) return;
  loading.value = true;
  await authStore.logout();
  loading.value = false;
  showModal.value = false;
  scheduledDate.value = '';
};
</script>

<template>
  <PCard pt:body:class="p-4 sm:px-7 sm:py-9">
    <template #title>
      <div class="border-line-400 flex items-center justify-between border-b pb-5 font-bold sm:pb-8">
        <p class="text-xl sm:text-2xl">{{ $t('delete_account.profile.section_title') }}</p>
      </div>
    </template>
    <template #content>
      <div
        class="mt-5 flex flex-col gap-4 rounded-xl border border-red-200 bg-red-50/40 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5"
      >
        <div class="flex flex-col gap-1">
          <p class="font-semibold text-neutral-900">{{ $t('delete_account.profile.row_title') }}</p>
          <p class="text-sm text-neutral-500">{{ $t('delete_account.profile.section_desc') }}</p>
        </div>
        <PButton
          :label="$t('delete_account.profile.button')"
          severity="danger"
          outlined
          class="w-full flex-none sm:w-auto"
          @click="showModal = true"
        />
      </div>
    </template>
  </PCard>

  <PagesProfileModalDeleteAccount
    v-model:visible="showModal"
    :loading="loading"
    :scheduled-date="scheduledDate"
    @confirm="handleConfirm"
    @done="handleDone"
  />
</template>
