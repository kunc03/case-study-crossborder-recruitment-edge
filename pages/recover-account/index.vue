<script setup lang="ts">
import { format } from 'date-fns';

/**
 * Recover Account (FSD 6).
 *
 * Two ways in:
 *  - the login gate in stores/auth.ts redirects here when a user signs in to an
 *    account that is pending deletion;
 *  - the same URL-fragment handoff as /delete-account, so a recovery email link
 *    or a mobile deep link works without a fresh login.
 *
 * `layout: false` for the same reasons as /delete-account -- see that file.
 */
definePageMeta({
  layout: false,
});

const router = useRouter();
const supabase = useSupabase();
const { t, locale } = useI18n();
const { restore } = useHandoffSession();
const { cancelDeletion, getDeletionStatus } = useAccountDeletion();

type PageState = 'loading' | 'confirm' | 'success' | 'not_pending' | 'awaiting_purge' | 'error';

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
  const langParam = new URLSearchParams(window.location.search).get('lang');
  if (langParam && langParam !== locale.value) {
    locale.value = langParam as typeof locale.value;
  }

  const result = await restore();

  if (result.status === 'expired') {
    fail('recover_account.errors.session_expired');
    return;
  }

  if (result.status === 'anonymous') {
    fail('recover_account.errors.not_authenticated');
    return;
  }

  const status = await getDeletionStatus();

  if (!status) {
    fail('recover_account.errors.system_error');
    return;
  }

  if (status.status === 'active') {
    pageState.value = 'not_pending';
    return;
  }

  // Window already elapsed: cancel_account_deletion() would raise
  // recovery_window_expired, so don't offer a button that cannot work. This is
  // a dead end by design, not an error -- render it as a plain status rather
  // than the red error card.
  if (status.status === 'awaiting_purge') {
    scheduledAt.value = status.deletion_scheduled_at ? new Date(status.deletion_scheduled_at) : null;
    pageState.value = 'awaiting_purge';
    return;
  }

  scheduledAt.value = status.deletion_scheduled_at ? new Date(status.deletion_scheduled_at) : null;
  daysRemaining.value = status.days_remaining;
  pageState.value = 'confirm';
});

const handleRecover = async () => {
  if (isSubmitting.value) return;
  isSubmitting.value = true;

  const { errorKey } = await cancelDeletion();
  isSubmitting.value = false;

  if (errorKey) {
    fail(errorKey);
    return;
  }

  // Session stays valid: the user is recovered and still signed in.
  pageState.value = 'success';
};

/** Leave the deletion in place and sign out -- the user stands by their choice. */
const handleKeepDeleting = async () => {
  if (isSubmitting.value) return;
  isSubmitting.value = true;
  await supabase.auth.signOut();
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
        <div class="h-2 w-full bg-gradient-to-r from-[#003433] to-[#0a4d4b]"></div>

        <!-- 1. LOADING -->
        <div v-if="pageState === 'loading'" class="flex flex-col items-center justify-center p-8 text-center sm:p-12">
          <div
            class="border-t-primary-500 h-10 w-10 animate-spin rounded-full border-4 border-t-4 border-neutral-200"
          ></div>
          <h3 class="mt-6 text-lg font-semibold text-neutral-700">{{ $t('recover_account.processing') }}</h3>
          <p class="mt-2 text-sm text-neutral-400">{{ $t('recover_account.processing_desc') }}</p>
        </div>

        <!-- 2. CONFIRM -->
        <div v-else-if="pageState === 'confirm'" class="p-8 sm:p-12">
          <div class="flex flex-col items-center text-center">
            <div class="flex h-16 w-16 items-center justify-center rounded-full bg-amber-50 text-amber-500">
              <svg class="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  stroke-width="2"
                  d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
                />
              </svg>
            </div>

            <h3 class="mt-6 text-xl font-bold text-neutral-900">{{ $t('recover_account.title') }}</h3>
            <p class="mt-3 text-sm leading-relaxed text-neutral-500">
              {{ $t('recover_account.subtitle', { date: formattedDate }) }}
            </p>
            <p v-if="daysRemaining !== null" class="mt-2 text-xs leading-relaxed text-neutral-400">
              {{ $t('recover_account.days_remaining', { days: daysRemaining }) }}
            </p>

            <div class="mt-8 flex w-full flex-col gap-3">
              <button
                :disabled="isSubmitting"
                class="flex w-full items-center justify-center rounded-xl bg-[#003433] py-3 text-sm font-semibold text-white shadow-md transition-all hover:bg-[#002423] active:scale-[0.98] disabled:opacity-50"
                @click="handleRecover"
              >
                <span
                  v-if="isSubmitting"
                  class="mr-2 h-4 w-4 animate-spin rounded-full border-2 border-white/35 border-t-transparent"
                ></span>
                {{ $t('recover_account.confirm_btn') }}
              </button>
              <button
                :disabled="isSubmitting"
                class="flex w-full items-center justify-center rounded-xl border border-neutral-200 py-3 text-sm font-semibold text-neutral-600 transition-all hover:bg-neutral-100 active:scale-[0.98] disabled:opacity-50"
                @click="handleKeepDeleting"
              >
                {{ $t('recover_account.keep_deleting_btn') }}
              </button>
            </div>
          </div>
        </div>

        <!-- 3. SUCCESS -->
        <div v-else-if="pageState === 'success'" class="p-8 sm:p-12">
          <div class="flex flex-col items-center text-center">
            <div class="flex h-16 w-16 items-center justify-center rounded-full bg-emerald-50 text-emerald-500">
              <svg class="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  stroke-width="2"
                  d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
                />
              </svg>
            </div>

            <h3 class="mt-6 text-xl font-bold text-neutral-900">{{ $t('recover_account.success_title') }}</h3>
            <p class="mt-3 text-sm leading-relaxed text-neutral-500">
              {{ $t('recover_account.success_desc') }}
            </p>

            <button
              class="mt-8 flex w-full items-center justify-center rounded-xl bg-neutral-900 py-3 text-sm font-semibold text-white transition-all hover:bg-neutral-800 active:scale-[0.98]"
              @click="goHome"
            >
              {{ $t('recover_account.back_to_home') }}
            </button>
          </div>
        </div>

        <!-- 4. NOT PENDING -->
        <div v-else-if="pageState === 'not_pending'" class="p-8 sm:p-12">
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

            <h3 class="mt-6 text-xl font-bold text-neutral-900">{{ $t('recover_account.not_pending_title') }}</h3>
            <p class="mt-3 text-sm leading-relaxed text-neutral-500">
              {{ $t('recover_account.not_pending_desc') }}
            </p>

            <button
              class="mt-8 flex w-full items-center justify-center rounded-xl bg-neutral-900 py-3 text-sm font-semibold text-white transition-all hover:bg-neutral-800 active:scale-[0.98]"
              @click="goHome"
            >
              {{ $t('recover_account.back_to_home') }}
            </button>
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

            <h3 class="mt-6 text-xl font-bold text-neutral-900">{{ $t('recover_account.awaiting_purge_title') }}</h3>
            <p class="mt-3 text-sm leading-relaxed text-neutral-500">
              {{ $t('recover_account.awaiting_purge_desc') }}
            </p>
            <p class="mt-2 text-xs text-neutral-400">
              {{ $t('recover_account.support_note') }}
            </p>

            <button
              class="mt-8 flex w-full items-center justify-center rounded-xl bg-neutral-900 py-3 text-sm font-semibold text-white transition-all hover:bg-neutral-800 active:scale-[0.98]"
              @click="goHome"
            >
              {{ $t('recover_account.back_to_home') }}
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

            <h3 class="mt-6 text-xl font-bold text-neutral-900">{{ $t('recover_account.invalid_action') }}</h3>
            <p class="mt-3 text-sm leading-relaxed text-red-500">
              {{ errorMessage }}
            </p>
            <p class="mt-2 text-xs text-neutral-400">
              {{ $t('recover_account.support_note') }}
            </p>

            <div class="mt-8 flex w-full flex-col gap-3">
              <button
                class="flex w-full items-center justify-center rounded-xl bg-[#003433] py-3 text-sm font-semibold text-white transition-all hover:bg-[#002423] active:scale-[0.98]"
                @click="goLogin"
              >
                {{ $t('recover_account.login_btn') }}
              </button>
              <button
                class="flex w-full items-center justify-center rounded-xl border border-neutral-200 py-3 text-sm font-semibold text-neutral-600 transition-all hover:bg-neutral-100 active:scale-[0.98]"
                @click="goHome"
              >
                {{ $t('recover_account.back_to_home') }}
              </button>
            </div>
          </div>
        </div>
      </div>

      <p class="mt-6 text-center text-xs text-neutral-400">
        {{ $t('recover_account.copyright') }}
      </p>
    </div>
  </div>
</template>
