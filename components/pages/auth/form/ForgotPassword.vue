<script lang="ts" setup>
import { PAGE } from '~/types/auth';
import { yupResolver } from '@primevue/forms/resolvers/yup';
import * as yup from 'yup';
import type { FormSubmitEvent } from '@primevue/forms/form';

const authStore = useAuthStore();
const { loading } = storeToRefs(authStore);

const initialValues = reactive({
  email: '',
});

const resolver = ref(
  yupResolver(
    yup.object().shape({
      email: yup
        .string()
        .email(useI18n().t('auth.forgot_password.errors.email_invalid'))
        .required(useI18n().t('auth.forgot_password.errors.email_required')),
    }),
  ),
);

const handleSubmit = async ({ valid, values }: FormSubmitEvent) => {
  if (valid) {
    await authStore.resetPassword(values.email);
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
        <img src="/svg/white-logo.svg" class="w-[88px]" alt="white logo" />
        <span class="mt-[70px] ml-9 block max-w-[348px] text-[55px] font-extrabold text-white">{{
          $t('auth.forgot_password.title')
        }}</span>
        <hr class="mt-6 ml-9 h-2 w-[163px] bg-white" />
      </div>
    </div>
    <div class="flex basis-full flex-col justify-center px-5 py-5 sm:px-12 sm:py-12 md:basis-1/2">
      <h3 class="text-xl font-bold">{{ $t('auth.forgot_password.title') }}</h3>
      <p class="mt-1 text-sm text-gray-500">{{ $t('auth.forgot_password.subtitle') }}</p>

      <PForm v-slot="$form" :initial-values :resolver class="mt-8 flex flex-col gap-4" @submit="handleSubmit">
        <div class="flex flex-col gap-1.5">
          <label for="email" class="text-xs font-medium text-gray-700">{{
            $t('auth.forgot_password.email_label')
          }}</label>
          <PInputText
            id="email"
            type="email"
            name="email"
            class="w-full rounded-xl py-3 text-sm"
            :placeholder="$t('auth.forgot_password.email_placeholder')"
            :invalid="$form.email?.invalid"
          />
          <PMessage v-if="$form.email?.invalid" severity="error" size="small" variant="simple">
            {{ $form.email.error?.message }}
          </PMessage>
        </div>

        <PButton
          :label="$t('auth.forgot_password.submit_button')"
          class="mt-2 w-full font-bold"
          type="submit"
          :loading="loading.resetPassword"
        />

        <div class="mt-8 text-center text-xs text-gray-500">
          <button
            type="button"
            class="text-primary-500 font-bold hover:underline"
            @click="authStore.redirectPage(PAGE.LOGIN)"
          >
            {{ $t('auth.forgot_password.back_to_login') }}
          </button>
        </div>
      </PForm>
    </div>
  </div>
</template>
