<script setup lang="ts">
import { format } from 'date-fns';

/**
 * Delete Account landing page (FSD 5-6).
 *
 * This is the URL the mobile app redirects to after its own confirmation and
 * countdown (FSD 1-4), with the user's live session in the URL fragment. Mobile
 * renders it in an in-app WebView with mixed content BLOCKED, so everything on
 * this page must be self-contained: inline SVG only, no external fonts, no CDN.
 *
 * `layout: false` on purpose -- layouts/default.vue does a blocking top-level
 * `await getLandingPage()` and mounts the chat widget and floating buttons, all
 * dead weight and extra sub-resource risk here. Consequence: no <PToast/>, so
 * every error renders in-page via the state machine below.
 */
definePageMeta({
  layout: false,
});

const router = useRouter();
const supabase = useSupabase();
const { t, locale } = useI18n();
const { restore } = useHandoffSession();
const { requestDeletion, cancelDeletion, getDeletionStatus } = useAccountDeletion();

type PageState = 'loading' | 'confirm' | 'success' | 'pending' | 'awaiting_purge' | 'error';

const pageState = ref<PageState>('loading');
const errorMessage = ref('');
const isSubmitting = ref(false);
const scheduledAt = ref<Date | null>(null);
const daysRemaining = ref<number | null>(null);

const formattedDate = computed(() => (scheduledAt.value ? format(scheduledAt.value, 'PPP') : ''));

const fail = (key: string) => {
  pageState.value = 'error';
  errorMessage.value = t(key);
};

onMounted(async () => {
  // Mobile does not send a locale; honour ?lang= if it ever starts to.
  const langParam = new URLSearchParams(window.location.search).get('lang');
  if (langParam && langParam !== locale.value) {
    locale.value = langParam as typeof locale.value;
  }

  const result = await restore();

  if (result.status === 'expired') {
    fail('delete_account.errors.session_expired');
    return;
  }

  if (result.status === 'anonymous') {
    fail('delete_account.errors.not_authenticated');
    return;
  }

  const status = await getDeletionStatus();

  if (!status) {
    fail('delete_account.errors.system_error');
    return;
  }

  if (status.status !== 'active') {
    scheduledAt.value = status.deletion_scheduled_at ? new Date(status.deletion_scheduled_at) : null;
    daysRemaining.value = status.days_remaining;
    // Past the window, cancel_account_deletion() raises recovery_window_expired,
    // so do NOT offer a recovery button that can only fail. Permanent deletion
    // is not implemented yet either, so say "being processed" rather than
    // implying the data is already gone.
    pageState.value = status.status === 'awaiting_purge' ? 'awaiting_purge' : 'pending';
    return;
  }

  pageState.value = 'confirm';
});

const handleConfirmDelete = async () => {
  if (isSubmitting.value) return;
  isSubmitting.value = true;

  const { scheduledAt: scheduled, errorKey } = await requestDeletion();

  if (errorKey) {
    isSubmitting.value = false;
    fail(errorKey);
    return;
  }

  scheduledAt.value = scheduled;
  pageState.value = 'success';
  isSubmitting.value = false;

  // Raw signOut, not authStore.logout() -- the store version navigates to '/'
  // and would wipe the success screen the user still needs to read.
  await supabase.auth.signOut();
};

/** Recovery straight from this page: a WebView user has nowhere else to go. */
const handleCancelDeletion = async () => {
  if (isSubmitting.value) return;
  isSubmitting.value = true;

  const { errorKey } = await cancelDeletion();
  isSubmitting.value = false;

  if (errorKey) {
    fail(errorKey);
    return;
  }

  scheduledAt.value = null;
  daysRemaining.value = null;
  await router.push('/');
};

const goHome = () => router.push('/');
const goLogin = () => router.push('/login');
</script>

<template>
  <div class="flex min-h-screen items-center justify-center bg-neutral-50 px-4 py-16 sm:px-6 lg:px-8">
    <div class="w-full max-w-md transition-all duration-300">
      <div
        class="relative overflow-hidden rounded-2xl border border-neutral-100/50 bg-white/80 shadow-xl backdrop-blur-md"
      >
        <!-- Top color accent bar -->
        <div class="h-2 w-full bg-gradient-to-r from-[#003433] to-[#0a4d4b]"></div>

        <!-- 1. LOADING -->
        <div v-if="pageState === 'loading'" class="flex flex-col items-center justify-center p-8 text-center sm:p-12">
          <div
            class="border-t-primary-500 h-10 w-10 animate-spin rounded-full border-4 border-t-4 border-neutral-200"
          ></div>
          <h3 class="mt-6 text-lg font-semibold text-neutral-700">{{ $t('delete_account.processing') }}</h3>
          <p class="mt-2 text-sm text-neutral-400">{{ $t('delete_account.processing_desc') }}</p>
        </div>

        <!-- 2. CONFIRM -->
        <div v-else-if="pageState === 'confirm'" class="p-8 sm:p-12">
          <div class="flex flex-col items-center text-center">
            <div class="flex h-16 w-16 items-center justify-center rounded-full bg-red-50 text-red-500">
              <svg class="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  stroke-width="2"
                  d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                />
              </svg>
            </div>

            <h3 class="mt-6 text-xl font-bold text-neutral-900">{{ $t('delete_account.title') }}</h3>
            <p class="mt-3 text-sm leading-relaxed text-neutral-500">
              {{ $t('delete_account.subtitle') }}
            </p>
            <p class="mt-2 text-xs leading-relaxed text-neutral-400">
              {{ $t('delete_account.description') }}
            </p>

            <div class="mt-8 flex w-full flex-col gap-3 sm:flex-row">
              <button
                :disabled="isSubmitting"
                class="flex w-full items-center justify-center rounded-xl bg-red-600 py-3 text-sm font-semibold text-white shadow-md transition-all hover:bg-red-700 active:scale-[0.98] disabled:opacity-50"
                @click="handleConfirmDelete"
              >
                <span
                  v-if="isSubmitting"
                  class="mr-2 h-4 w-4 animate-spin rounded-full border-2 border-white/35 border-t-transparent"
                ></span>
                {{ $t('delete_account.confirm_btn') }}
              </button>
              <button
                :disabled="isSubmitting"
                class="flex w-full items-center justify-center rounded-xl border border-neutral-200 py-3 text-sm font-semibold text-neutral-600 transition-all hover:bg-neutral-100 active:scale-[0.98] disabled:opacity-50"
                @click="goHome"
              >
                {{ $t('delete_account.cancel_btn') }}
              </button>
            </div>
          </div>
        </div>

        <!-- 3. SUCCESS -->
        <div v-else-if="pageState === 'success'" class="p-8 sm:p-12">
          <div class="flex flex-col items-center text-center">
            <div class="flex h-16 w-16 items-center justify-center rounded-full bg-amber-50 text-amber-500">
              <svg class="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  stroke-width="2"
                  d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
                />
              </svg>
            </div>

            <h3 class="mt-6 text-xl font-bold text-neutral-900">{{ $t('delete_account.success_title') }}</h3>
            <p class="mt-3 text-sm leading-relaxed text-neutral-500">
              {{ $t('delete_account.success_desc', { date: formattedDate }) }}
            </p>
            <p class="mt-1 text-xs text-neutral-400">
              {{ $t('delete_account.success_note') }}
            </p>

            <button
              class="mt-8 flex w-full items-center justify-center rounded-xl bg-neutral-900 py-3 text-sm font-semibold text-white transition-all hover:bg-neutral-800 active:scale-[0.98]"
              @click="goHome"
            >
              {{ $t('delete_account.back_to_home') }}
            </button>
          </div>
        </div>

        <!-- 4. PENDING — already requested; offer recovery in place -->
        <div v-else-if="pageState === 'pending'" class="p-8 sm:p-12">
          <div class="flex flex-col items-center text-center">
            <div class="flex h-16 w-16 items-center justify-center rounded-full bg-blue-50 text-blue-500">
              <svg class="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  stroke-width="2"
                  d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                />
              </svg>
            </div>

            <h3 class="mt-6 text-xl font-bold text-neutral-900">{{ $t('delete_account.pending_title') }}</h3>
            <p class="mt-3 text-sm leading-relaxed text-neutral-500">
              {{ $t('delete_account.pending_desc', { date: formattedDate }) }}
            </p>
            <p v-if="daysRemaining !== null" class="mt-1 text-xs text-neutral-400">
              {{ $t('delete_account.pending_days', { days: daysRemaining }) }}
            </p>

            <div class="mt-8 flex w-full flex-col gap-3">
              <button
                :disabled="isSubmitting"
                class="flex w-full items-center justify-center rounded-xl bg-[#003433] py-3 text-sm font-semibold text-white shadow-md transition-all hover:bg-[#002423] active:scale-[0.98] disabled:opacity-50"
                @click="handleCancelDeletion"
              >
                <span
                  v-if="isSubmitting"
                  class="mr-2 h-4 w-4 animate-spin rounded-full border-2 border-white/35 border-t-transparent"
                ></span>
                {{ $t('delete_account.pending_recover_btn') }}
              </button>
              <button
                :disabled="isSubmitting"
                class="flex w-full items-center justify-center rounded-xl border border-neutral-200 py-3 text-sm font-semibold text-neutral-600 transition-all hover:bg-neutral-100 active:scale-[0.98] disabled:opacity-50"
                @click="goHome"
              >
                {{ $t('delete_account.back_to_home') }}
              </button>
            </div>
          </div>
        </div>

        <!-- 5. AWAITING PURGE — window elapsed, recovery no longer possible -->
        <div v-else-if="pageState === 'awaiting_purge'" class="p-8 sm:p-12">
          <div class="flex flex-col items-center text-center">
            <div class="flex h-16 w-16 items-center justify-center rounded-full bg-neutral-100 text-neutral-500">
              <svg class="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  stroke-width="2"
                  d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
                />
              </svg>
            </div>

            <h3 class="mt-6 text-xl font-bold text-neutral-900">{{ $t('delete_account.awaiting_purge_title') }}</h3>
            <p class="mt-3 text-sm leading-relaxed text-neutral-500">
              {{ $t('delete_account.awaiting_purge_desc') }}
            </p>
            <p class="mt-2 text-xs text-neutral-400">
              {{ $t('delete_account.support_note') }}
            </p>

            <button
              class="mt-8 flex w-full items-center justify-center rounded-xl bg-neutral-900 py-3 text-sm font-semibold text-white transition-all hover:bg-neutral-800 active:scale-[0.98]"
              @click="goHome"
            >
              {{ $t('delete_account.back_to_home') }}
            </button>
          </div>
        </div>

        <!-- 6. ERROR -->
        <div v-else-if="pageState === 'error'" class="p-8 sm:p-12">
          <div class="flex flex-col items-center text-center">
            <div class="flex h-16 w-16 items-center justify-center rounded-full bg-red-50 text-red-500">
              <svg class="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  stroke-width="2"
                  d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
                />
              </svg>
            </div>

            <h3 class="mt-6 text-xl font-bold text-neutral-900">{{ $t('delete_account.invalid_action') }}</h3>
            <p class="mt-3 text-sm leading-relaxed text-red-500">
              {{ errorMessage }}
            </p>
            <p class="mt-2 text-xs text-neutral-400">
              {{ $t('delete_account.support_note') }}
            </p>

            <div class="mt-8 flex w-full flex-col gap-3">
              <button
                class="flex w-full items-center justify-center rounded-xl bg-[#003433] py-3 text-sm font-semibold text-white transition-all hover:bg-[#002423] active:scale-[0.98]"
                @click="goLogin"
              >
                {{ $t('delete_account.login_btn') }}
              </button>
              <button
                class="flex w-full items-center justify-center rounded-xl border border-neutral-200 py-3 text-sm font-semibold text-neutral-600 transition-all hover:bg-neutral-100 active:scale-[0.98]"
                @click="goHome"
              >
                {{ $t('delete_account.back_to_home') }}
              </button>
            </div>
          </div>
        </div>
      </div>

      <p class="mt-6 text-center text-xs text-neutral-400">
        {{ $t('delete_account.copyright') }}
      </p>
    </div>
  </div>
</template>
