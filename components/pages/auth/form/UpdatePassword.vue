<script lang="ts" setup>
import { PAGE } from '~/types/auth';
import { yupResolver } from '@primevue/forms/resolvers/yup';
import * as yup from 'yup';
import type { FormSubmitEvent } from '@primevue/forms/form';

const authStore = useAuthStore();
const { loading } = storeToRefs(authStore);

const initialValues = reactive({
  password: '',
  confirm_password: '',
});

const resolver = ref(
  yupResolver(
    yup.object().shape({
      password: yup
        .string()
        .min(6, useI18n().t('auth.update_password.errors.password_min'))
        .required(useI18n().t('auth.update_password.errors.password_required')),
      confirm_password: yup
        .string()
        .oneOf([yup.ref('password')], useI18n().t('auth.update_password.errors.password_match'))
        .required(useI18n().t('auth.update_password.errors.confirm_password_required')),
    }),
  ),
);

const handleSubmit = async ({ valid, values }: FormSubmitEvent) => {
  if (valid) {
    await authStore.updatePassword(values.password);
  }
};

onMounted(async () => {
  const supabase = useSupabase();
  if (window.location.hash) {
    const hash = new URLSearchParams(window.location.hash.substring(1));
    const accessToken = hash.get('access_token');
    const refreshToken = hash.get('refresh_token');

    if (accessToken && refreshToken) {
      const { data, error } = await supabase.auth.setSession({
        access_token: accessToken,
        refresh_token: refreshToken,
      });

      if (!error && data.session) {
        authStore.setSession(data.session, false);
      }

      // Clean up the hash
      history.replaceState(null, '', window.location.pathname);
    }
  } else {
    // If no hash and not authenticated, redirect to login
    const { data } = await supabase.auth.getSession();
    if (!data.session) {
      if (authStore.viewportWidth >= 1024) {
        authStore.setPage(PAGE.LOGIN);
      } else {
        await navigateTo('/login');
      }
    } else {
      authStore.setSession(data.session, false);
    }
  }
});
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
          $t('auth.update_password.title')
        }}</span>
        <hr class="mt-6 ml-9 h-2 w-[163px] bg-white" />
      </div>
    </div>
    <div class="flex basis-full flex-col justify-center px-5 py-5 sm:px-12 sm:py-12 md:basis-1/2">
      <h3 class="text-xl font-bold">{{ $t('auth.update_password.title') }}</h3>
      <p class="mt-1 text-sm text-gray-500">{{ $t('auth.update_password.subtitle') }}</p>

      <PForm v-slot="$form" :initial-values :resolver class="mt-8 flex flex-col gap-4" @submit="handleSubmit">
        <div class="flex flex-col gap-1.5">
          <label for="password" class="text-xs font-medium text-gray-700">{{
            $t('auth.update_password.password_label')
          }}</label>
          <PPassword
            id="password"
            name="password"
            class="w-full text-sm"
            :placeholder="$t('auth.update_password.password_placeholder')"
            :toggle-mask="true"
            :feedback="true"
            :invalid="$form.password?.invalid"
            fluid
            pt:pcinput:root:class="rounded-xl py-3"
          />
          <PMessage v-if="$form.password?.invalid" severity="error" size="small" variant="simple">
            {{ $form.password.error?.message }}
          </PMessage>
        </div>

        <div class="flex flex-col gap-1.5">
          <label for="confirm_password" class="text-xs font-medium text-gray-700">{{
            $t('auth.update_password.confirm_password_label')
          }}</label>
          <PPassword
            id="confirm_password"
            name="confirm_password"
            class="w-full text-sm"
            :placeholder="$t('auth.update_password.confirm_password_placeholder')"
            :toggle-mask="true"
            :feedback="false"
            :invalid="$form.confirm_password?.invalid"
            fluid
            pt:pcinput:root:class="rounded-xl py-3"
          />
          <PMessage v-if="$form.confirm_password?.invalid" severity="error" size="small" variant="simple">
            {{ $form.confirm_password.error?.message }}
          </PMessage>
        </div>

        <PButton
          :label="$t('auth.update_password.submit_button')"
          class="mt-2 w-full font-bold"
          type="submit"
          :loading="loading.updatePassword"
        />
      </PForm>
    </div>
  </div>
</template>
