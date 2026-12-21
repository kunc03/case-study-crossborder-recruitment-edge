<script lang="ts" setup>
import { PAGE, type RegisterPayload } from '~/types/auth';
import { yupResolver } from '@primevue/forms/resolvers/yup';
import * as yup from 'yup';
import type { FormSubmitEvent } from '@primevue/forms/form';
import { format } from 'date-fns';

const authStore = useAuthStore();
const { loading, error } = storeToRefs(authStore);
const toast = useToast();
useViewportAuth(PAGE.REGISTER);

const initialValues = reactive({
  full_name: '',
  gender: '',
  birth_date: null,
  phone: '',
  email: '',
  password: '',
  confirm_password: '',
});

const genderOptions = computed(() => [
  { label: useI18n().t('auth.register.genders.male'), value: 'male' },
  { label: useI18n().t('auth.register.genders.female'), value: 'female' },
]);

const resolver = ref(
  yupResolver(
    yup.object().shape({
      full_name: yup.string().required(useI18n().t('auth.register.errors.fullname_required')),
      gender: yup.string().required(useI18n().t('auth.register.errors.gender_required')),
      birth_date: yup.date().nullable().required(useI18n().t('auth.register.errors.birthdate_required')),
      phone: yup.string().required(useI18n().t('auth.register.errors.phone_required')),
      email: yup
        .string()
        .matches(/^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/, useI18n().t('auth.register.errors.email_invalid'))
        .required(useI18n().t('auth.register.errors.email_required')),
      password: yup
        .string()
        .min(6, useI18n().t('auth.register.errors.password_min'))
        .required(useI18n().t('auth.register.errors.password_required')),
      confirm_password: yup
        .string()
        .oneOf([yup.ref('password')], useI18n().t('auth.register.errors.password_match'))
        .required(useI18n().t('auth.register.errors.confirm_password_required')),
    }),
  ),
);

const handleSubmit = async (event: FormSubmitEvent) => {
  const { valid, values, errors: formErrors } = event;

  if (valid && values) {
    const payload = { ...values } as RegisterPayload;

    // Format birth_date to string if it's a Date object
    if (payload.birth_date instanceof Date) {
      payload.birth_date = format(payload.birth_date, 'yyyy-MM-dd');
    }

    await authStore.register(payload);
  } else if (formErrors) {
    // Show toast if validation fails so user knows why
    const errorMessages = Object.values(formErrors);
    if (errorMessages.length > 0 && errorMessages[0].length > 0) {
      toast.add({
        severity: 'error',
        summary: 'Validation Error',
        detail: errorMessages[0][0].message || 'Please check the form for errors',
        life: 3000,
      });
    }
  }
};
</script>

<template>
  <div class="flex h-full w-full rounded-l-lg">
    <!-- Left Side (Design) -->
    <div class="relative hidden basis-1/2 overflow-hidden rounded-l-lg md:block">
      <div class="absolute inset-0 z-0 bg-[url(/images/auth.svg)]">
        <div class="bg-primary-500/60 h-full w-full"></div>
      </div>
      <div class="relative z-10 h-full p-6">
        <img src="/svg/white-logo.svg" class="w-[88px]" alt="white logo" />
        <span class="mt-[70px] ml-9 block max-w-[348px] text-[40px] leading-tight font-extrabold text-white">{{
          $t('auth.register.welcome')
        }}</span>
        <hr class="mt-6 ml-9 h-2 w-[163px] bg-white" />
      </div>
    </div>

    <!-- Right Side (Form) -->
    <div class="flex basis-full flex-col overflow-y-auto px-5 py-5 sm:px-12 sm:py-8 md:basis-1/2">
      <h3 class="text-xl font-bold text-gray-900">{{ $t('auth.register.title') }}</h3>
      <p class="mt-1 text-sm text-gray-500">{{ $t('auth.register.subtitle') }}</p>

      <PForm
        v-slot="$form"
        :initial-values="initialValues"
        :resolver="resolver"
        class="mt-6 flex flex-col gap-4"
        @submit="handleSubmit"
      >
        <!-- Full Name -->
        <div class="flex flex-col gap-1.5">
          <label for="full_name" class="text-xs font-medium text-gray-700">{{
            $t('auth.register.fullname_label')
          }}</label>
          <PInputText
            id="full_name"
            name="full_name"
            class="w-full rounded-xl py-2.5 text-sm"
            :placeholder="$t('auth.register.fullname_placeholder')"
            :invalid="$form.full_name?.invalid"
          />
          <PMessage v-if="$form.full_name?.invalid" severity="error" size="small" variant="simple">
            {{ $form.full_name?.error?.message }}
          </PMessage>
        </div>

        <div class="grid grid-cols-2 gap-4">
          <!-- Gender -->
          <div class="flex flex-col gap-1.5">
            <label for="gender" class="text-xs font-medium text-gray-700">{{ $t('auth.register.gender_label') }}</label>
            <PSelect
              id="gender"
              name="gender"
              :options="genderOptions"
              option-label="label"
              option-value="value"
              :placeholder="$t('auth.register.gender_placeholder')"
              class="w-full rounded-xl py-0 text-sm"
              :invalid="$form.gender?.invalid"
            >
              <template #value="slotProps">
                <div v-if="slotProps.value" class="py-2.5 text-sm">
                  {{ genderOptions.find((g) => g.value === slotProps.value)?.label }}
                </div>
                <span v-else class="py-2.5 text-sm text-gray-400">
                  {{ slotProps.placeholder }}
                </span>
              </template>
            </PSelect>
            <PMessage v-if="$form.gender?.invalid" severity="error" size="small" variant="simple">
              {{ $form.gender?.error?.message }}
            </PMessage>
          </div>

          <!-- Birth Date -->
          <div class="flex flex-col gap-1.5">
            <label for="birth_date" class="text-xs font-medium text-gray-700">{{
              $t('auth.register.birthdate_label')
            }}</label>
            <PDatePicker
              id="birth_date"
              name="birth_date"
              class="w-full rounded-xl text-sm"
              :placeholder="$t('auth.register.birthdate_placeholder')"
              date-format="yy-mm-dd"
              :invalid="$form.birth_date?.invalid"
              fluid
              pt:input:class="py-2.5"
              :manual-input="false"
            />
            <PMessage v-if="$form.birth_date?.invalid" severity="error" size="small" variant="simple">
              {{ $form.birth_date?.error?.message }}
            </PMessage>
          </div>
        </div>

        <div class="flex flex-col gap-1.5">
          <label for="phone" class="text-xs font-medium text-gray-700">{{ $t('auth.register.phone_label') }}</label>
          <!-- Hidden input to register the field in PForm -->
          <PInputText name="phone" class="hidden" />
          <GlobalInputPhoneInput
            id="phone"
            name="phone"
            :model-value="$form.phone?.value"
            :placeholder="$t('auth.register.phone_placeholder')"
            :invalid="$form.phone?.invalid"
            default-code="+62"
            @update:model-value="
              (val: string) => {
                $form.phone.value = val;
              }
            "
          />
          <PMessage v-if="$form.phone?.invalid" severity="error" size="small" variant="simple">
            {{ $form.phone?.error?.message }}
          </PMessage>
        </div>

        <!-- Email -->
        <div class="flex flex-col gap-1.5">
          <label for="email" class="text-xs font-medium text-gray-700">{{ $t('auth.login.email_label') }}</label>
          <PInputText
            id="email"
            name="email"
            type="email"
            class="w-full rounded-xl py-2.5 text-sm"
            placeholder="email@example.com"
            :invalid="$form.email?.invalid || !!error.register"
            @input="authStore.resetError()"
          />
          <PMessage v-if="$form.email?.invalid || error.register" severity="error" size="small" variant="simple">
            {{ error.register || $form.email?.error?.message }}
          </PMessage>
        </div>

        <!-- Password -->
        <div class="flex flex-col gap-1.5">
          <label for="password" class="text-xs font-medium text-gray-700">{{
            $t('auth.register.password_label')
          }}</label>
          <PPassword
            id="password"
            name="password"
            class="w-full text-sm"
            :placeholder="$t('auth.register.password_placeholder')"
            :toggle-mask="true"
            :feedback="false"
            :invalid="$form.password?.invalid"
            fluid
            pt:pcinput:root:class="rounded-xl py-2.5"
          />
          <PMessage v-if="$form.password?.invalid" severity="error" size="small" variant="simple">
            {{ $form.password?.error?.message }}
          </PMessage>
        </div>

        <!-- Confirm Password -->
        <div class="flex flex-col gap-1.5">
          <label for="confirm_password" class="text-xs font-medium text-gray-700">{{
            $t('auth.register.confirm_password_label')
          }}</label>
          <PPassword
            id="confirm_password"
            name="confirm_password"
            class="w-full text-sm"
            :placeholder="$t('auth.register.confirm_password_placeholder')"
            :toggle-mask="true"
            :feedback="false"
            :invalid="$form.confirm_password?.invalid"
            fluid
            pt:pcinput:root:class="rounded-xl py-2.5"
          />
          <PMessage v-if="$form.confirm_password?.invalid" severity="error" size="small" variant="simple">
            {{ $form.confirm_password?.error?.message }}
          </PMessage>
        </div>

        <PButton
          :label="$t('auth.register.submit_button')"
          class="mt-2 w-full font-bold"
          type="submit"
          :disabled="!$form.valid"
          :loading="loading.login"
        />

        <div class="relative mt-6">
          <hr class="border-line-300" />
          <span class="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-white px-3 text-xs">{{
            $t('auth.register.register_with')
          }}</span>
        </div>

        <div class="mt-6 flex flex-col gap-5">
          <PButton class="w-full font-bold" severity="secondary" outlined @click="authStore.signInWithGoogle">
            <img src="/svg/google.svg" alt="logo google" />
            <span>{{ $t('auth.register.continue_with_google') }}</span>
          </PButton>
        </div>

        <div class="mt-2 text-center text-xs text-gray-500">
          {{ $t('auth.register.has_account') }}
          <button
            type="button"
            class="text-primary-500 font-bold hover:underline"
            @click="authStore.redirectPage(PAGE.LOGIN)"
          >
            {{ $t('auth.register.login_now') }}
          </button>
        </div>
      </PForm>
    </div>
  </div>
</template>

<style scoped>
/* Custom styling to match Login.vue if needed */
</style>
