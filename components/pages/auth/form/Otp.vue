<script lang="ts" setup>
import { PAGE } from '~/types/auth';

const authStore = useAuthStore();
const { error, loading } = storeToRefs(useAuthStore());
useViewportAuth(PAGE.OTP);

const otp = ref('');
const minutes = ref('00');
const seconds = ref('00');
const resendLoading = ref(false);
const THROTTLE_TIMEOUT = 60;

const hasResendCode = computed(() => minutes.value !== '00' || seconds.value !== '00');
const isValidFormat = computed(() => otp.value.length === 6);

let timerInterval: ReturnType<typeof setInterval> | null = null;

const startTimer = () => {
  if (timerInterval) clearInterval(timerInterval);
  const endTime = Date.now() + THROTTLE_TIMEOUT * 1000;

  const updateTime = () => {
    const now = Date.now();
    const distance = Math.max(0, Math.ceil((endTime - now) / 1000));

    if (distance <= 0) {
      if (timerInterval) clearInterval(timerInterval);
      minutes.value = '00';
      seconds.value = '00';
      return;
    }

    const m = Math.floor(distance / 60);
    const s = distance % 60;

    minutes.value = m.toString().padStart(2, '0');
    seconds.value = s.toString().padStart(2, '0');
  };

  updateTime();
  timerInterval = setInterval(updateTime, 1000);
};

const resetTimer = () => {
  minutes.value = '01';
  seconds.value = '00';
  startTimer();
};

const handleSubmit = async () => {
  if (isValidFormat.value) {
    const email = localStorage.getItem('verify-otp-email') || '';

    await authStore.verifyOtp({
      email: email,
      token: otp.value,
    });
  }
};

const resendOtp = async () => {
  if (hasResendCode.value || resendLoading.value) return;

  const email = localStorage.getItem('verify-otp-email') || '';
  if (!email) {
    useToast().add({
      severity: 'error',
      summary: 'Error',
      detail: 'Email not found. Please try logging in again.',
      life: 3000,
    });
    return;
  }

  // 1. Tampilkan "Sending..."
  resendLoading.value = true;

  try {
    const { AuthService } = await import('~/services/auth');
    const authService = new AuthService();
    await authService.sendOTP({ email });

    useToast().add({
      severity: 'success',
      summary: 'Success',
      detail: 'A new verification code has been sent to your email.',
      life: 3000,
    });
  } catch (err: unknown) {
    console.error('[resendOtp] Error:', err);
    useToast().add({
      severity: 'error',
      summary: 'Error',
      detail: 'Failed to resend verification code. Please try again.',
      life: 3000,
    });
  } finally {
    // 2. Hilangkan status sending & mulai countdown (hasResendCode akan bernilai true)
    resendLoading.value = false;
    resetTimer();
  }
};

const toBack = async () => {
  authStore.redirectPage(PAGE.LOGIN);
};

onMounted(() => {
  startTimer();
});

onUnmounted(() => {
  if (timerInterval) clearInterval(timerInterval);
});
</script>

<template>
  <div class="h-full w-full p-8">
    <div class="mb-15">
      <PButton outlined class="rounded-xl px-[13px]" @click="toBack">
        <IconArrowLeft />
      </PButton>
    </div>
    <div class="mx-auto flex w-full max-w-[560px] flex-col">
      <h3 class="text-center font-bold">{{ $t('auth.otp.title') }}</h3>
      <p class="mt-5 text-center text-sm">
        {{ $t('auth.otp.subtitle') }}
      </p>
      <div class="mt-5 flex justify-center">
        <GlobalInputOtp v-model="otp" :length="6" />
      </div>
      <span v-if="hasResendCode" class="mt-5 block text-center text-sm font-medium"
        >{{ $t('auth.otp.resend_in') }} <span class="text-primary-500">{{ minutes }}:{{ seconds }}</span></span
      >
      <span
        v-else
        role="link"
        class="mt-5 block text-center text-sm font-medium underline"
        :class="resendLoading ? 'cursor-not-allowed opacity-50' : 'cursor-pointer'"
        @click="resendOtp"
        >{{ resendLoading ? 'Sending...' : $t('auth.otp.resend_button') }}</span
      >
      <div class="mx-auto mt-5 w-full max-w-[380px]">
        <PButton
          class="w-full font-semibold"
          :label="$t('auth.otp.submit_button')"
          :severity="otp.length !== 6 ? 'secondary' : 'primary'"
          :disabled="!isValidFormat"
          :loading="loading.otp"
          @click="handleSubmit"
        />
      </div>

      <span v-if="error.otp" class="mt-5 block text-center text-sm"
        >{{ $t('auth.otp.errors.invalid') }}
        <span class="text-primary-500 font-semibold">{{ $t('auth.otp.errors.try_again') }}</span></span
      >
    </div>
  </div>
</template>
