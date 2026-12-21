<script lang="ts" setup>
import { PAGE, type CompleteProfile } from '~/types/auth';
import { yupResolver } from '@primevue/forms/resolvers/yup';
import * as yup from 'yup';
import type { FormSubmitEvent } from '@primevue/forms/form';
import { format } from 'date-fns';

const { completeProfile, hideModal } = useAuthStore();
const { loading, user } = storeToRefs(useAuthStore());
const { viewportWidth } = useViewportAuth(PAGE.COMPLETE_PROFILE);

const gender = computed(() => [
  { value: 'male', label: useI18n().t('auth.register.genders.male') },
  { value: 'female', label: useI18n().t('auth.register.genders.female') },
]);

const initialValues = reactive({
  full_name: user.value?.full_name || '',
  gender: user.value?.gender || '',
  birth_date: user.value?.birth_date || '',
  phone: user.value?.phone || '',
});

const resolver = ref(
  yupResolver(
    yup.object().shape({
      full_name: yup.string().required(useI18n().t('auth.complete_profile.errors.fullname_required')),
      gender: yup.string().required(useI18n().t('auth.complete_profile.errors.gender_required')),
      birth_date: yup.date().required(useI18n().t('auth.complete_profile.errors.birthdate_required')),
      phone: yup.string().required(useI18n().t('auth.complete_profile.errors.phone_required')),
    }),
  ),
);

const handleSubmit = async (event: FormSubmitEvent) => {
  const { valid, values } = event;
  if (valid && values) {
    let formattedDate = '';

    if (values.birth_date) {
      try {
        formattedDate = format(values.birth_date as Date, 'yyyy-MM-dd');
      } catch (e) {
        formattedDate = '';
      }
    }

    const formattedValues = {
      ...values,
      birth_date: formattedDate,
    };

    completeProfile(formattedValues as CompleteProfile);
  }
};

onMounted(() => {
  if (user.value?.full_name && user.value?.gender && user.value?.birth_date && user.value?.phone) {
    if (viewportWidth.value > 640) {
      hideModal();
    } else {
      navigateTo('/');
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
          $t('auth.complete_profile.welcome')
        }}</span>
        <p class="mt-6 ml-9 text-xl font-semibold text-white">
          {{ $t('auth.complete_profile.welcome_subtitle') }}
        </p>
        <hr class="mt-6 ml-9 h-2 w-[163px] bg-white" />
      </div>
      <div class="absolute right-3 bottom-1 z-0 flex">
        <img src="/images/character-1.svg" alt="character" />
        <img src="/images/character-2.svg" alt="character" />
      </div>
    </div>
    <div class="basis-2/2 px-5 py-5 sm:px-12 sm:py-12 md:basis-1/2">
      <h3 class="font-bold">{{ $t('auth.complete_profile.title') }}</h3>
      <PForm v-slot="$form" :initial-values :resolver class="mt-5 flex flex-col gap-5" @submit="handleSubmit">
        <div class="flex-auto">
          <label for="full_name" class="mb-1.5 block text-xs font-medium">{{
            $t('auth.complete_profile.fullname_label')
          }}</label>
          <PInputText
            id="full_name"
            name="full_name"
            type="text"
            class="w-full rounded-xl py-3.5 text-sm placeholder:text-neutral-400"
            :placeholder="$t('auth.complete_profile.fullname_placeholder')"
            :invalid="$form.full_name?.invalid"
          />
          <PMessage v-if="$form.full_name?.invalid" severity="error" size="small" variant="simple">{{
            $form.full_name.error?.message
          }}</PMessage>
        </div>
        <div class="flex-auto">
          <label for="gender" class="mb-1.5 block text-xs font-medium">{{
            $t('auth.complete_profile.gender_label')
          }}</label>
          <PSelect
            label-id="gender"
            name="gender"
            class="w-full rounded-xl py-1.5 text-sm placeholder:text-neutral-400"
            :placeholder="$t('auth.complete_profile.gender_placeholder')"
            :options="gender"
            option-label="label"
            option-value="value"
            pt:option-label:class="text-sm"
            :invalid="$form.gender?.invalid"
          />
          <PMessage v-if="$form.gender?.invalid" severity="error" size="small" variant="simple">{{
            $form.gender.error?.message
          }}</PMessage>
        </div>
        <div class="flex-auto">
          <label for="birth_date" class="mb-1.5 block text-xs font-medium">{{
            $t('auth.complete_profile.birthdate_label')
          }}</label>
          <PDatePicker
            label-id="birth_date"
            name="birth_date"
            class="w-full"
            input-class="rounded-xl py-3.5 text-sm placeholder:text-neutral-400"
            :placeholder="$t('auth.complete_profile.birthdate_placeholder')"
            date-format="dd/mm/yy"
            show-icon
            fluid
            icon-display="input"
            :invalid="$form.birth_date?.invalid"
          />
          <PMessage v-if="$form.birth_date?.invalid" severity="error" size="small" variant="simple">{{
            $form.birth_date.error?.message
          }}</PMessage>
        </div>
        <div class="flex-auto">
          <label for="phone" class="mb-1.5 block text-xs font-medium">{{
            $t('auth.complete_profile.phone_label')
          }}</label>
          <PInputText
            id="phone"
            name="phone"
            type="text"
            class="w-full rounded-xl py-3.5 text-sm placeholder:text-neutral-400"
            :placeholder="$t('auth.complete_profile.phone_placeholder')"
            :invalid="$form.phone?.invalid"
          />
          <PMessage v-if="$form.phone?.invalid" severity="error" size="small" variant="simple">{{
            $form.phone.error?.message
          }}</PMessage>
        </div>
        <PButton
          :label="$t('auth.complete_profile.submit_button')"
          class="w-full"
          type="submit"
          :loading="loading.completeProfile"
        />
      </PForm>
    </div>
  </div>
</template>
