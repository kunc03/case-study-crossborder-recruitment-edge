<script lang="ts" setup>
import { PAGE, type LoginPayload } from '~/types/auth';
import { yupResolver } from '@primevue/forms/resolvers/yup';
import * as yup from 'yup';
import type { FormSubmitEvent } from '@primevue/forms/form';

const authStore = useAuthStore();
const { loading } = storeToRefs(authStore);
useViewportAuth(PAGE.LOGIN);

const initialValues = reactive({
  email: 'candidate@kakehashi-bridge.example',
  password: 'KakehashiDemo2026!',
});

const resolver = ref(
  yupResolver(
    yup.object().shape({
      email: yup
        .string()
        .matches(/^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/, useI18n().t('auth.login.errors.email_invalid'))
        .required(useI18n().t('auth.login.errors.email_required')),
      password: yup.string().required(useI18n().t('auth.login.errors.password_required')),
    }),
  ),
);

const handleSubmit = async ({ valid, values }: FormSubmitEvent) => {
  if (valid) {
    await authStore.login({
      ...values,
    } as LoginPayload);
  }
};

const loginAsDemoRole = async (email: string, redirectPath?: string) => {
  await authStore.login({
    email,
    password: 'KakehashiDemo2026!',
  } as LoginPayload);
  if (redirectPath) {
    await navigateTo(redirectPath);
  }
};
</script>

<template>
  <div class="flex h-full w-full rounded-l-lg">
    <div class="relative hidden basis-1/2 overflow-hidden rounded-l-lg md:block">
      <div class="absolute inset-0 z-0 bg-[url(/images/auth.svg)]">
        <div class="bg-primary-500/60 h-full w-full"></div>
      </div>
      <div class="relative z-10 h-full p-6">
        <img src="/svg/white-logo.svg" class="w-[88px]" alt="Kakehashi white logo" />
        <span class="mt-[70px] ml-9 block max-w-[348px] text-[55px] font-extrabold text-white">{{
          $t('auth.login.welcome')
        }}</span>
        <hr class="mt-6 ml-9 h-2 w-[163px] bg-white" />
      </div>
    </div>
    <div class="flex basis-full flex-col justify-center px-5 py-5 sm:px-12 sm:py-12 md:basis-1/2">
      <h3 class="text-xl font-bold">{{ $t('auth.login.title') }}</h3>
      <p class="mt-1 text-sm text-gray-500">{{ $t('auth.login.subtitle') }}</p>

      <PForm v-slot="$form" :initial-values :resolver class="mt-6 flex flex-col gap-4" @submit="handleSubmit">
        <div class="flex flex-col gap-1.5">
          <label for="email" class="text-xs font-medium text-gray-700">{{ $t('auth.login.email_label') }}</label>
          <PInputText
            id="email"
            type="email"
            name="email"
            class="w-full rounded-xl py-3 text-sm"
            :placeholder="$t('auth.login.email_placeholder')"
            :invalid="$form.email?.invalid"
          />
          <PMessage v-if="$form.email?.invalid" severity="error" size="small" variant="simple">
            {{ $form.email.error?.message }}
          </PMessage>
        </div>

        <div class="flex flex-col gap-1.5">
          <label for="password" class="text-xs font-medium text-gray-700">{{ $t('auth.login.password_label') }}</label>
          <PPassword
            id="password"
            name="password"
            class="w-full text-sm"
            :placeholder="$t('auth.login.password_placeholder')"
            :toggle-mask="true"
            :feedback="false"
            :invalid="$form.password?.invalid"
            fluid
            pt:pcinput:root:class="rounded-xl py-3"
          />
          <PMessage v-if="$form.password?.invalid" severity="error" size="small" variant="simple">
            {{ $form.password.error?.message }}
          </PMessage>
          <div class="mt-1 text-right">
            <button
              type="button"
              class="text-primary-500 text-xs font-semibold hover:underline"
              @click="authStore.redirectPage(PAGE.FORGOT_PASSWORD)"
            >
              {{ $t('auth.login.forgot_password') }}
            </button>
          </div>
        </div>

        <PButton :label="$t('auth.login.title')" class="mt-2 w-full font-bold" type="submit" :loading="loading.login" />

        <!-- One-Click Multi-Portal Demo Quick Access -->
        <div class="mt-2 rounded-xl border border-teal-200 bg-teal-50/70 p-3 text-xs">
          <p class="mb-2 font-bold text-teal-900">Quick Multi-Portal Demo Sign-In</p>
          <div class="grid grid-cols-3 gap-2">
            <button
              type="button"
              class="rounded-lg bg-[#0098a1] px-2 py-2 font-semibold text-white hover:bg-[#007d85] cursor-pointer"
              @click="loginAsDemoRole('candidate@kakehashi-bridge.example', '/applied-job')"
            >
              Candidate
            </button>
            <button
              type="button"
              class="rounded-lg bg-indigo-600 px-2 py-2 font-semibold text-white hover:bg-indigo-700 cursor-pointer"
              @click="loginAsDemoRole('employer@mirai-precision.example', '/employer')"
            >
              Employer
            </button>
            <button
              type="button"
              class="rounded-lg bg-slate-800 px-2 py-2 font-semibold text-white hover:bg-slate-900 cursor-pointer"
              @click="loginAsDemoRole('admin@kakehashi-bridge.example', '/admin')"
            >
              Admin
            </button>
          </div>
        </div>

        <div class="relative mt-4">
          <hr class="border-gray-200" />
          <span
            class="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-white px-3 text-xs text-gray-400"
            >{{ $t('auth.login.or_login_with') }}</span
          >
        </div>

        <div class="mt-2">
          <PButton class="w-full font-bold" severity="secondary" outlined @click="authStore.signInWithGoogle">
            <img src="/svg/google.svg" class="mr-2 h-5 w-5" alt="logo google" />
            <span>{{ $t('auth.login.continue_with_google') }}</span>
          </PButton>
        </div>

        <div class="mt-4 text-center text-xs text-gray-500">
          {{ $t('auth.login.no_account') }}
          <button
            type="button"
            class="text-primary-500 font-bold hover:underline"
            @click="authStore.redirectPage(PAGE.REGISTER)"
          >
            {{ $t('auth.login.register_now') }}
          </button>
        </div>
      </PForm>
    </div>
  </div>
</template>
