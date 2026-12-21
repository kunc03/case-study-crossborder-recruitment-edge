<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useSupabase } from '~/composables/useSupabase';

definePageMeta({
  layout: 'default',
});

const route = useRoute();
const router = useRouter();
const supabase = useSupabase();
const { t } = useI18n();

// Page states: 'loading' | 'confirm' | 'success' | 'already' | 'error'
const pageState = ref<'loading' | 'confirm' | 'success' | 'already' | 'error'>('loading');
const errorMessage = ref(t('unsubscribe.errors.invalid_token'));
const userName = ref('');
const isSubmitting = ref(false);

let userId = '';
let broadcastId = '';

onMounted(async () => {
  const token = route.query.token as string;
  if (!token) {
    pageState.value = 'error';
    return;
  }

  try {
    // Decode Base64 token
    const decodedJson = atob(token);
    const parsed = JSON.parse(decodedJson);

    if (!parsed.u || !parsed.b) {
      pageState.value = 'error';
      return;
    }

    userId = parsed.u;
    broadcastId = parsed.b;

    // Check user's current subscription status
    const { data: profile, error } = await supabase
      .from('profiles')
      .select('full_name, email_subscribed')
      .eq('id', userId)
      .single();

    if (error || !profile) {
      pageState.value = 'error';
      errorMessage.value = t('unsubscribe.errors.profile_not_found');
      return;
    }

    userName.value = profile.full_name || 'User';

    if (profile.email_subscribed === false) {
      pageState.value = 'already';
    } else {
      pageState.value = 'confirm';
    }
  } catch (err) {
    console.error('Unsubscribe initialization error:', err);
    pageState.value = 'error';
  }
});

const handleConfirmUnsubscribe = async () => {
  if (isSubmitting.value) return;
  isSubmitting.value = true;

  try {
    const { data, error } = await supabase.rpc('unsubscribe_user_via_token', {
      user_id: userId,
      broadcast_id: broadcastId,
    });

    if (error || !data) {
      pageState.value = 'error';
      errorMessage.value = t('unsubscribe.errors.system_error');
    } else {
      pageState.value = 'success';
    }
  } catch (err) {
    console.error('RPC unsubscribe execution error:', err);
    pageState.value = 'error';
    errorMessage.value = t('unsubscribe.errors.connection_error');
  } finally {
    isSubmitting.value = false;
  }
};

const handleCancel = () => {
  // Redirect back to home
  router.push('/');
};
</script>

<template>
  <div class="flex min-h-[70vh] items-center justify-center bg-neutral-50 px-4 py-16 sm:px-6 lg:px-8">
    <div class="w-full max-w-md transition-all duration-300">
      <!-- Premium Glassmorphic Card Container -->
      <div
        class="relative overflow-hidden rounded-2xl border border-neutral-100/50 bg-white/80 shadow-xl backdrop-blur-md"
      >
        <!-- Top color accent bar -->
        <div class="h-2 w-full bg-gradient-to-r from-[#003433] to-[#0a4d4b]"></div>

        <!-- 1. LOADING STATE -->
        <div v-if="pageState === 'loading'" class="flex flex-col items-center justify-center p-8 text-center sm:p-12">
          <div
            class="border-t-primary-500 h-10 w-10 animate-spin rounded-full border-4 border-t-4 border-neutral-200"
          ></div>
          <h3 class="mt-6 text-lg font-semibold text-neutral-700">{{ $t('unsubscribe.processing') }}</h3>
          <p class="mt-2 text-sm text-neutral-400">{{ $t('unsubscribe.processing_desc') }}</p>
        </div>

        <!-- 2. CONFIRM STATE -->
        <div v-else-if="pageState === 'confirm'" class="p-8 sm:p-12">
          <div class="flex flex-col items-center text-center">
            <!-- Icon -->
            <div class="flex h-16 w-16 items-center justify-center rounded-full bg-amber-50 text-amber-500">
              <svg class="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  stroke-width="2"
                  d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                />
              </svg>
            </div>

            <h3 class="mt-6 text-xl font-bold text-neutral-900">{{ $t('unsubscribe.title') }}</h3>
            <p class="mt-3 text-sm leading-relaxed text-neutral-500">
              {{ $t('unsubscribe.subtitle', { name: userName }) }}
            </p>
            <p class="mt-2 text-xs leading-relaxed text-neutral-400">
              {{ $t('unsubscribe.description') }}
            </p>

            <div class="mt-8 flex w-full flex-col gap-3 sm:flex-row">
              <button
                :disabled="isSubmitting"
                class="flex w-full items-center justify-center rounded-xl bg-[#003433] py-3 text-sm font-semibold text-white shadow-md transition-all hover:bg-[#002423] active:scale-[0.98] disabled:opacity-50"
                @click="handleConfirmUnsubscribe"
              >
                <span
                  v-if="isSubmitting"
                  class="mr-2 h-4 w-4 animate-spin rounded-full border-2 border-white/35 border-t-transparent"
                ></span>
                {{ $t('unsubscribe.confirm_btn') }}
              </button>
              <button
                :disabled="isSubmitting"
                class="flex w-full items-center justify-center rounded-xl border border-neutral-200 py-3 text-sm font-semibold text-neutral-600 transition-all hover:bg-neutral-100 active:scale-[0.98] disabled:opacity-50"
                @click="handleCancel"
              >
                {{ $t('unsubscribe.cancel_btn') }}
              </button>
            </div>
          </div>
        </div>

        <!-- 3. SUCCESS STATE -->
        <div v-else-if="pageState === 'success'" class="p-8 sm:p-12">
          <div class="flex flex-col items-center text-center">
            <!-- Icon -->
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

            <h3 class="mt-6 text-xl font-bold text-neutral-900">{{ $t('unsubscribe.success_title') }}</h3>
            <p class="mt-3 text-sm leading-relaxed text-neutral-500">
              {{ $t('unsubscribe.success_desc') }}
            </p>
            <p class="mt-1 text-xs text-neutral-400">
              {{ $t('unsubscribe.success_note') }}
            </p>

            <button
              class="mt-8 flex w-full items-center justify-center rounded-xl bg-neutral-900 py-3 text-sm font-semibold text-white transition-all hover:bg-neutral-800 active:scale-[0.98]"
              @click="handleCancel"
            >
              {{ $t('unsubscribe.back_to_home') }}
            </button>
          </div>
        </div>

        <!-- 4. ALREADY STATE -->
        <div v-else-if="pageState === 'already'" class="p-8 sm:p-12">
          <div class="flex flex-col items-center text-center">
            <!-- Icon -->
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

            <h3 class="mt-6 text-xl font-bold text-neutral-900">{{ $t('unsubscribe.already_title') }}</h3>
            <p class="mt-3 text-sm leading-relaxed text-neutral-500">
              {{ $t('unsubscribe.already_desc', { name: userName }) }}
            </p>
            <p class="mt-1 text-xs text-neutral-400">
              {{ $t('unsubscribe.already_note') }}
            </p>

            <button
              class="mt-8 flex w-full items-center justify-center rounded-xl bg-neutral-900 py-3 text-sm font-semibold text-white transition-all hover:bg-neutral-800 active:scale-[0.98]"
              @click="handleCancel"
            >
              {{ $t('unsubscribe.back_to_home') }}
            </button>
          </div>
        </div>

        <!-- 5. ERROR STATE -->
        <div v-else-if="pageState === 'error'" class="p-8 sm:p-12">
          <div class="flex flex-col items-center text-center">
            <!-- Icon -->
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

            <h3 class="mt-6 text-xl font-bold text-neutral-900">{{ $t('unsubscribe.invalid_action') }}</h3>
            <p class="mt-3 text-sm leading-relaxed text-red-500">
              {{ errorMessage }}
            </p>
            <p class="mt-2 text-xs text-neutral-400">
              {{ $t('unsubscribe.support_note') }}
            </p>

            <button
              class="mt-8 flex w-full items-center justify-center rounded-xl bg-neutral-900 py-3 text-sm font-semibold text-white transition-all hover:bg-neutral-800 active:scale-[0.98]"
              @click="handleCancel"
            >
              {{ $t('unsubscribe.back_to_home') }}
            </button>
          </div>
        </div>
      </div>

      <!-- Bottom footer label -->
      <p class="mt-6 text-center text-xs text-neutral-400">
        {{ $t('unsubscribe.copyright') }}
      </p>
    </div>
  </div>
</template>
