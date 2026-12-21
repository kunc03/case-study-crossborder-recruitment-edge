<script setup lang="ts">
import * as yup from 'yup';
import { yupResolver } from '@primevue/forms/resolvers/yup';
import type { WorkExperience } from '~/types/profile';
import type { FormSubmitEvent } from '@primevue/forms/form';
import { getMonth, getYear } from 'date-fns';
interface Props {
  visible: boolean;
  data: WorkExperience | null;
}
const props = defineProps<Props>();
const emit = defineEmits(['update:visible']);

const profileStore = useProfileStore();
const { t } = useI18n();
const { loading, showModal } = storeToRefs(profileStore);

const monthOptions = computed(() => [
  { value: '01', label: t('profile.work_experience.modal.months.01') },
  { value: '02', label: t('profile.work_experience.modal.months.02') },
  { value: '03', label: t('profile.work_experience.modal.months.03') },
  { value: '04', label: t('profile.work_experience.modal.months.04') },
  { value: '05', label: t('profile.work_experience.modal.months.05') },
  { value: '06', label: t('profile.work_experience.modal.months.06') },
  { value: '07', label: t('profile.work_experience.modal.months.07') },
  { value: '08', label: t('profile.work_experience.modal.months.08') },
  { value: '09', label: t('profile.work_experience.modal.months.09') },
  { value: '10', label: t('profile.work_experience.modal.months.10') },
  { value: '11', label: t('profile.work_experience.modal.months.11') },
  { value: '12', label: t('profile.work_experience.modal.months.12') },
]);

const currentYear = new Date().getFullYear();
const yearOptions = reactive([...Array.from({ length: 50 }, (_, i) => `${currentYear - i}`)]);

const initialValues = reactive({
  company_name: '',
  position: '',
  start_date_month: '',
  start_date_year: '',
  end_date_month: '',
  end_date_year: '',
  description: '',
  skill: [''],
});

const resolver = computed(() =>
  yupResolver(
    yup.object().shape({
      company_name: yup.string().required(t('profile.work_experience.form.company_required')),
      position: yup.string().required(t('profile.work_experience.form.position_required')),
      start_date_month: yup.string().required(t('profile.work_experience.form.start_month_required')),
      start_date_year: yup.string().required(t('profile.work_experience.form.start_year_required')),
      end_date_month: yup.string().required(t('profile.work_experience.form.end_month_required')),
      end_date_year: yup.string().required(t('profile.work_experience.form.end_year_required')),
      description: yup.string().required(t('profile.work_experience.form.description_required')),
      skill: yup
        .array()
        .of(yup.string().required(t('profile.work_experience.form.skill_required')))
        .min(1, t('profile.work_experience.form.skill_min')),
    }),
  ),
);

const handleSubmit = async ({ valid, values }: FormSubmitEvent) => {
  if (valid) {
    if (props.data?.id) {
      profileStore.updateWorkExperience({
        id: props.data.id,
        company_name: values.company_name,
        position: values.position,
        start_date: `${values.start_date_year}-${values.start_date_month}-01`,
        end_date: `${values.end_date_year}-${values.end_date_month}-01`,
        description: values.description,
        skill: initialValues.skill.join(','),
      });
    } else {
      profileStore.createWorkExperience({
        company_name: values.company_name,
        position: values.position,
        start_date: `${values.start_date_year}-${values.start_date_month}-01`,
        end_date: `${values.end_date_year}-${values.end_date_month}-01`,
        description: values.description,
        skill: initialValues.skill.join(','),
      });
    }
  }
};

const handleDelete = () => {
  if (props.data?.id) {
    profileStore.deleteWorkExperience({ id: props.data.id });
  }
};

const addSkill = () => {
  if (initialValues.skill.every((i) => i)) {
    initialValues.skill.push('');
  }
};

const deleteSkill = (index: number) => {
  if (initialValues.skill.length > 1) {
    initialValues.skill.splice(index, 1);
  }
};

watch(
  () => props.data,
  (val) => {
    if (val) {
      initialValues.company_name = val?.company_name;
      initialValues.position = val?.position;
      initialValues.description = val?.description;
      initialValues.start_date_month = val.start_date
        ? String(getMonth(new Date(val.start_date)) + 1).padStart(2, '0')
        : '';
      initialValues.start_date_year = val.start_date ? `${getYear(new Date(val.start_date))}` : '';
      initialValues.end_date_month = val.end_date ? String(getMonth(new Date(val.end_date)) + 1).padStart(2, '0') : '';
      initialValues.end_date_year = val.end_date ? `${getYear(new Date(val.end_date))}` : '';

      initialValues.skill = val?.skill.split(',');
    }
  },
  { immediate: true },
);
</script>

<template>
  <PForm
    v-slot="$form"
    :initial-values="initialValues"
    :resolver
    class="border-t-line-400 flex flex-col gap-5 border-t pt-6"
    @submit="handleSubmit"
  >
    <div class="flex flex-col gap-1.5">
      <label for="company_name" class="text-xs font-medium">{{ $t('profile.work_experience.modal.company') }}</label>
      <PInputText
        id="company_name"
        name="company_name"
        :placeholder="$t('profile.work_experience.modal.company_placeholder')"
        class="rounded-xl py-3.5 text-sm placeholder:text-neutral-400"
      />
      <PMessage v-if="$form.company_name?.invalid" severity="error" size="small" variant="simple">
        {{ $form.company_name.error?.message }}
      </PMessage>
    </div>
    <div class="flex flex-col gap-1.5">
      <label for="position" class="text-xs font-medium">{{
        $t('profile.work_experience.modal.recent_position')
      }}</label>
      <PInputText
        id="position"
        name="position"
        class="rounded-xl py-3.5 text-sm placeholder:text-neutral-400"
        :placeholder="$t('profile.work_experience.modal.position_placeholder')"
      />
      <PMessage v-if="$form.position?.invalid" severity="error" size="small" variant="simple">
        {{ $form.position.error?.message }}
      </PMessage>
    </div>
    <div class="flex flex-col gap-1.5">
      <label for="description" class="text-xs font-medium">{{ $t('profile.work_experience.modal.description') }}</label>
      <PTextarea
        id="description"
        name="description"
        class="rounded-xl py-3.5 text-sm placeholder:text-neutral-400"
        rows="4"
        :placeholder="$t('profile.work_experience.modal.description_placeholder')"
      />
      <PMessage v-if="$form.description?.invalid" severity="error" size="small" variant="simple">
        {{ $form.description.error?.message }}
      </PMessage>
    </div>
    <div class="grid grid-cols-12 gap-5">
      <div class="col-span-12 flex flex-col gap-1.5 sm:col-span-6">
        <label for="start-date-month" class="text-xs font-medium">{{
          $t('profile.work_experience.modal.start_date')
        }}</label>
        <div class="flex gap-5">
          <PSelect
            id="start-date-month"
            class="basis-6/12 rounded-xl py-1.5 text-sm placeholder:text-neutral-400"
            :placeholder="$t('profile.work_experience.modal.month')"
            :options="monthOptions"
            option-value="value"
            option-label="label"
            name="start_date_month"
          />
          <PSelect
            id="start-date-year"
            class="basis-6/12 rounded-xl py-1.5 text-sm placeholder:text-neutral-400"
            :placeholder="$t('profile.work_experience.modal.year')"
            :options="yearOptions"
            name="start_date_year"
          />
        </div>
        <PMessage
          v-if="$form.start_date_month?.invalid || $form.start_date_year?.invalid"
          severity="error"
          size="small"
          variant="simple"
        >
          {{ $form.start_date_month.error?.message || $form.start_date_year.error?.message }}
        </PMessage>
      </div>
      <div class="col-span-12 flex flex-col gap-1.5 sm:col-span-6">
        <label for="end-date-month" class="text-xs font-medium">{{
          $t('profile.work_experience.modal.end_date')
        }}</label>
        <div class="flex gap-5">
          <PSelect
            id="end-date-month"
            class="basis-6/12 rounded-xl py-1.5 text-sm placeholder:text-neutral-400"
            :placeholder="$t('profile.work_experience.modal.month')"
            :options="monthOptions"
            option-value="value"
            option-label="label"
            name="end_date_month"
          />
          <PSelect
            id="end-date-year"
            class="basis-6/12 rounded-xl py-1.5 text-sm placeholder:text-neutral-400"
            :placeholder="$t('profile.work_experience.modal.year')"
            :options="yearOptions"
            name="end_date_year"
          />
        </div>
        <PMessage
          v-if="$form.end_date_month?.invalid || $form.end_date_year?.invalid"
          severity="error"
          size="small"
          variant="simple"
        >
          {{ $form.end_date_month.error?.message || $form.end_date_year.error?.message }}
        </PMessage>
      </div>
    </div>
    <div class="flex flex-col gap-1.5">
      <div class="flex justify-between">
        <label for="recent-position" class="text-xs font-medium">{{
          $t('profile.work_experience.modal.skills')
        }}</label>
        <button class="text-primary cursor-pointer text-xs font-semibold" @click="addSkill">
          {{ $t('profile.work_experience.modal.add_skill') }}
        </button>
      </div>
      <div v-for="(item, index) in initialValues.skill" :key="index" name="skill" class="flex flex-col gap-2.5">
        <div class="flex flex-col gap-1.5">
          <div class="relative">
            <PInputText
              :id="`recent-position-${index}`"
              v-model="initialValues.skill[index]"
              class="w-full rounded-xl py-3.5 text-sm placeholder:text-neutral-400"
              :class="{ 'pr-8': index >= 1 }"
              :name="`skill[${index}]`"
              :placeholder="$t('profile.work_experience.modal.skills_placeholder')"
            />
            <button
              v-if="index >= 1"
              type="button"
              class="absolute top-1/2 right-0 -translate-y-1/2 p-3"
              @click="deleteSkill(index)"
            >
              <IconMinusCircle class="h-5 w-5 text-red-500" />
            </button>
          </div>
          <PMessage v-if="($form.skill as any)?.[index]?.invalid" severity="error" size="small" variant="simple">
            {{ ($form.skill as any)?.[index]?.error?.message }}
          </PMessage>
        </div>
      </div>
    </div>
    <div class="grid grid-cols-12 gap-3 sm:flex sm:justify-end">
      <PButton
        :label="$t('profile.personal_info.cancel')"
        outlined
        class="col-span-6 px-8"
        :disabled="loading.workExperience"
        @click="$emit('update:visible', false)"
      />
      <PButton
        v-if="data?.id"
        :label="$t('profile.education.modal.delete')"
        severity="danger"
        class="col-span-6 px-8"
        :disabled="loading.workExperience"
        @click="showModal.deleteWorkExperience = true"
      />
      <PButton
        :label="$t('profile.personal_info.save')"
        class="px-8"
        type="submit"
        :loading="loading.workExperience"
        :class="{ 'col-span-6': !data?.id, 'col-span-12': data?.id }"
      />
    </div>
  </PForm>
  <PagesProfileModalDeleteWorkExperience
    v-model:visible="showModal.deleteWorkExperience"
    :loading="loading.deleteWorkExperience"
    @confirm="handleDelete"
  />
</template>
