<script setup lang="ts">
import type { Education, EducationType, OrganizationExperience, Achievement } from '~/types/profile';
import * as yup from 'yup';
import { yupResolver } from '@primevue/forms/resolvers/yup';
import type { FormSubmitEvent } from '@primevue/forms/form';

interface Props {
  visible: boolean;
  data: Education | null;
}

const profileStore = useProfileStore();
const { t } = useI18n();
const { showModal, loading } = storeToRefs(profileStore);
const props = defineProps<Props>();
const emit = defineEmits(['update:visible']);

const educationTypes = computed(() => [
  { label: t('profile.education.modal.types.highschool'), value: 'highschool' },
  { label: t('profile.education.modal.types.university'), value: 'university' },
]);

const initialValues = reactive({
  type: '',
  institution_name: '',
  graduation_year: '',
  field_of_study: '',
  score: '',
  organization_experiences: [{ name: '', position: '', start_date: null, end_date: null, description: '' }],
  achievements: [{ name: '', year: '', description: '' }],
  degree: '',
});

const formRefEducation = ref(null);
const resolver = computed(() =>
  yupResolver(
    yup.object().shape({
      type: yup.string().required(t('profile.education.form.type_required')),
      institution_name: yup.string().required(t('profile.education.form.institution_required')),
      graduation_year: yup.string().required(t('profile.education.form.grad_year_required')),
      field_of_study: yup.string().required(t('profile.education.form.field_required')),
      score: yup
        .string()
        .required(t('profile.education.form.score_required'))
        .test('max-score', function (value) {
          const { type } = this.parent;
          const numValue = parseFloat(value);

          if (isNaN(numValue)) {
            return this.createError({ message: t('profile.education.form.score_invalid') });
          }

          if (type === 'highschool' && numValue > 100) {
            return this.createError({ message: t('profile.education.form.score_max_hs') });
          }

          if (type === 'university' && numValue > 5) {
            return this.createError({ message: t('profile.education.form.score_max_uni') });
          }

          return true;
        }),
      degree: yup.string().when('type', {
        is: 'university',
        then: (schema: yup.StringSchema) => schema.required(t('profile.education.form.degree_required')),
        otherwise: (schema: yup.StringSchema) => schema.nullable().notRequired(),
      }),
      // Validasi Tanggal Selesai tidak boleh mendahului Tanggal Mulai pada Pengalaman Organisasi
      organization_experiences: yup.array().of(
        yup.object().shape({
          name: yup.string().nullable(),
          position: yup.string().nullable(),
          start_date: yup.mixed().nullable(),
          end_date: yup
            .mixed()
            .nullable()
            .test('is-after-or-equal-start-date', t('profile.education.form.org_end_date_invalid'), function (endDate) {
              const { start_date } = this.parent;
              if (!endDate || !start_date) return true;
              return new Date(endDate as string | Date).getTime() >= new Date(start_date as string | Date).getTime();
            }),
          description: yup.string().nullable(),
        }),
      ),
    }),
  ),
);

const handleSubmit = async ({ valid, values }: FormSubmitEvent) => {
  if (valid) {
    const payload: Education = {
      type: values.type,
      school_name: values.institution_name,
      graduation_year: parseInt(values.graduation_year),
      field_of_study: values.field_of_study,
      score: parseFloat(values.score),
      degree: values.degree,
      organization_experiences: (values.organization_experiences as OrganizationExperience[]).filter(
        (i: OrganizationExperience) => i.name.trim() !== '',
      ),
      achievements: (values.achievements as Achievement[])
        .filter((i: Achievement) => i.name.trim() !== '')
        .map((i: Achievement) => ({ ...i, year: i.year ? parseInt(i.year.toString()) : null })),
    };

    if (props.data?.id) {
      profileStore.updateEducation({
        id: props.data.id,
        ...payload,
      });
    } else {
      profileStore.createEducation(payload);
    }
  }
};

const handleDelete = () => {
  if (props.data?.id) {
    profileStore.deleteEducation({ id: props.data.id });
  }
};

const addOrganizationExperience = () => {
  initialValues.organization_experiences.push({
    name: '',
    position: '',
    start_date: null,
    end_date: null,
    description: '',
  });
};

const deleteOrganizationExperience = (index: number) => {
  if (initialValues.organization_experiences.length > 1) {
    initialValues.organization_experiences.splice(index, 1);
  } else {
    initialValues.organization_experiences[0] = {
      name: '',
      position: '',
      start_date: null,
      end_date: null,
      description: '',
    };
  }
};

const addAchievement = () => {
  initialValues.achievements.push({ name: '', year: null, description: '' });
};

const deleteAchievement = (index: number) => {
  if (initialValues.achievements.length > 1) {
    initialValues.achievements.splice(index, 1);
  } else {
    initialValues.achievements[0] = { name: '', year: null, description: '' };
  }
};

watch(
  () => props.data,
  (val) => {
    if (val) {
      initialValues.type = val?.type;
      initialValues.institution_name = val?.school_name;
      initialValues.graduation_year = val?.graduation_year?.toString() || '';
      initialValues.field_of_study = val?.field_of_study;
      initialValues.score = val?.score?.toString() || '';
      initialValues.organization_experiences =
        val?.organization_experiences && val.organization_experiences.length > 0
          ? val.organization_experiences.map((org: OrganizationExperience) => ({
              ...org,
              start_date: org.start_date ? new Date(org.start_date) : null,
              end_date: org.end_date ? new Date(org.end_date) : null,
            }))
          : [{ name: '', position: '', start_date: null, end_date: null, description: '' }];
      initialValues.achievements =
        val?.achievements && val.achievements.length > 0
          ? JSON.parse(JSON.stringify(val.achievements))
          : [{ name: '', year: null, description: '' }];
      initialValues.degree = val?.degree || '';
    }
  },
  { immediate: true },
);

const isNumber = (evt: KeyboardEvent) => {
  const charCode = evt.which ? evt.which : evt.keyCode;

  // hanya boleh angka 0-9 (48–57) dan titik (46)
  if (charCode > 31 && (charCode < 48 || charCode > 57) && charCode !== 46) {
    evt.preventDefault();
  }
  if (charCode === 46 && String(initialValues.score).includes('.')) {
    evt.preventDefault();
  }
};
</script>

<template>
  <PForm
    ref="formRefEducation"
    v-slot="$form"
    :initial-values="initialValues"
    :resolver="resolver"
    class="border-t-line-400 flex flex-col gap-5 border-t pt-6"
    @submit="handleSubmit"
  >
    <div>
      <GlobalInputDropdown
        v-model="initialValues.type"
        name="type"
        :label="$t('profile.education.modal.type_label')"
        :options="educationTypes"
        filter
        :invalid="$form?.type?.invalid"
        :error="$form?.type?.error?.message || ''"
      />
    </div>
    <div class="flex w-full flex-col gap-2">
      <p class="text-[2.917vw] font-medium sm:text-sm">
        {{ $t('profile.education.modal.university') || 'Institution Name' }}
      </p>
      <PInputText
        v-model="initialValues.institution_name"
        name="institution_name"
        :placeholder="$t('profile.education.modal.institution_placeholder')"
        class="h-[49px] rounded-[11px] text-[2.917vw] sm:text-sm"
        fluid
      />
      <PMessage v-if="$form.institution_name?.invalid" severity="error" size="small" variant="simple">
        {{ $form.institution_name.error?.message }}
      </PMessage>
    </div>
    <div class="flex w-full flex-col gap-2">
      <p class="text-[2.917vw] font-medium sm:text-sm">{{ $t('profile.education.graduation_year') }}</p>
      <PInputText
        v-model="initialValues.graduation_year"
        name="graduation_year"
        :placeholder="$t('profile.education.modal.grad_year_placeholder')"
        class="h-[49px] rounded-[11px] text-[2.917vw] sm:text-sm"
        fluid
        @keypress="isNumber"
      />
      <PMessage v-if="$form.graduation_year?.invalid" severity="error" size="small" variant="simple">
        {{ $form.graduation_year.error?.message }}
      </PMessage>
    </div>
    <div class="flex w-full flex-col gap-2">
      <p class="text-[2.917vw] font-medium sm:text-sm">{{ $t('profile.education.field_of_study') }}</p>
      <PInputText
        v-model="initialValues.field_of_study"
        name="field_of_study"
        :placeholder="$t('profile.education.modal.study_placeholder')"
        class="h-[49px] rounded-[11px] text-[2.917vw] sm:text-sm"
        fluid
      />
      <PMessage v-if="$form.field_of_study?.invalid" severity="error" size="small" variant="simple">
        {{ $form.field_of_study.error?.message }}
      </PMessage>
    </div>
    <div class="flex w-full flex-col gap-2">
      <p class="text-[2.917vw] font-medium sm:text-sm">{{ $t('profile.education.score') }}</p>
      <PInputText
        v-model="initialValues.score"
        name="score"
        :placeholder="$t('profile.education.modal.score_placeholder')"
        class="h-[49px] rounded-[11px] text-[2.917vw] sm:text-sm"
        fluid
        @keypress="isNumber"
      />
      <PMessage v-if="$form.score?.invalid" severity="error" size="small" variant="simple">
        {{ $form.score.error?.message }}
      </PMessage>
    </div>
    <div v-if="initialValues.type === 'university'" class="flex w-full flex-col gap-2">
      <p class="text-[2.917vw] font-medium sm:text-sm">{{ $t('profile.education.degree') }}</p>
      <PInputText
        v-model="initialValues.degree"
        name="degree"
        :placeholder="$t('profile.education.modal.degree_placeholder')"
        class="h-[49px] rounded-[11px] text-[2.917vw] sm:text-sm"
        fluid
      />
      <PMessage v-if="$form.degree?.invalid" severity="error" size="small" variant="simple">
        {{ $form.degree?.error?.message }}
      </PMessage>
    </div>
    <!-- Organization Experience -->
    <div class="flex flex-col gap-4">
      <div class="flex items-center justify-between">
        <p class="text-[2.917vw] font-medium sm:text-sm">{{ $t('profile.education.org_exp') }}</p>
        <button
          type="button"
          class="text-primary cursor-pointer text-xs font-semibold"
          @click="addOrganizationExperience()"
        >
          {{ $t('profile.education.modal.add_org') }}
        </button>
      </div>

      <div
        v-for="(item, index) in initialValues.organization_experiences"
        :key="index"
        class="border-line-300 relative flex flex-col gap-3 rounded-xl border p-4"
      >
        <button
          v-if="initialValues.organization_experiences.length > 1 || item.name || item.position"
          type="button"
          class="absolute top-2 right-2 cursor-pointer p-1"
          @click="deleteOrganizationExperience(index)"
        >
          <IconMinusCircle class="h-5 w-5 text-red-500" />
        </button>

        <div class="grid grid-cols-2 gap-3">
          <div class="flex flex-col gap-1.5">
            <label class="text-xs font-medium text-gray-700">{{ $t('profile.education.modal.org_name_label') }}</label>
            <PInputText
              v-model="item.name"
              :name="`organization_experiences[${index}].name`"
              :placeholder="$t('profile.education.modal.org_placeholder')"
              class="w-full rounded-xl py-2.5 text-sm"
            />
          </div>
          <div class="flex flex-col gap-1.5">
            <label class="text-xs font-medium text-gray-700">{{ $t('profile.education.modal.position_label') }}</label>
            <PInputText
              v-model="item.position"
              :name="`organization_experiences[${index}].position`"
              placeholder="e.g. Ketua"
              class="w-full rounded-xl py-2.5 text-sm"
            />
          </div>
        </div>

        <div class="grid grid-cols-2 gap-3">
          <div class="flex flex-col gap-1.5">
            <label class="text-xs font-medium text-gray-700">{{
              $t('profile.education.modal.start_date_label')
            }}</label>
            <PDatePicker
              v-model="item.start_date"
              :name="`organization_experiences[${index}].start_date`"
              date-format="yy-mm-dd"
              class="w-full rounded-xl text-sm"
              fluid
              pt:input:class="py-2.5"
            />
          </div>
          <div class="flex flex-col gap-1.5">
            <label class="text-xs font-medium text-gray-700">{{ $t('profile.education.modal.end_date_label') }}</label>
            <PDatePicker
              v-model="item.end_date"
              :name="`organization_experiences[${index}].end_date`"
              :invalid="
                !!(
                  ($form as any)?.[`organization_experiences[${index}].end_date`]?.invalid ||
                  ($form.organization_experiences as any)?.[index]?.end_date?.invalid
                )
              "
              date-format="yy-mm-dd"
              class="w-full rounded-xl text-sm"
              fluid
              pt:input:class="py-2.5"
            />
            <!-- Tampilkan error message jika Tanggal Selesai tidak valid -->
            <PMessage
              v-if="
                ($form as any)?.[`organization_experiences[${index}].end_date`]?.invalid ||
                ($form.organization_experiences as any)?.[index]?.end_date?.invalid
              "
              severity="error"
              size="small"
              variant="simple"
            >
              {{
                ($form as any)?.[`organization_experiences[${index}].end_date`]?.error?.message ||
                ($form.organization_experiences as any)?.[index]?.end_date?.error?.message
              }}
            </PMessage>
          </div>
        </div>

        <div class="flex flex-col gap-1.5">
          <label class="text-xs font-medium text-gray-700">{{ $t('profile.education.modal.description_label') }}</label>
          <PTextarea
            v-model="item.description"
            :name="`organization_experiences[${index}].description`"
            :placeholder="$t('profile.education.modal.description_placeholder')"
            class="w-full rounded-xl py-2.5 text-sm"
            rows="2"
            auto-resize
          />
        </div>
      </div>
    </div>

    <!-- Achievement -->
    <div class="mt-2 flex flex-col gap-4">
      <div class="flex items-center justify-between">
        <p class="text-[2.917vw] font-medium sm:text-sm">{{ $t('profile.education.modal.achievement_title') }}</p>
        <button type="button" class="text-primary cursor-pointer text-xs font-semibold" @click="addAchievement()">
          {{ $t('profile.education.modal.add_achievement') }}
        </button>
      </div>

      <div
        v-for="(item, index) in initialValues.achievements"
        :key="index"
        class="border-line-300 relative flex flex-col gap-3 rounded-xl border p-4"
      >
        <button
          v-if="initialValues.achievements.length > 1 || item.name || item.year"
          type="button"
          class="absolute top-2 right-2 cursor-pointer p-1"
          @click="deleteAchievement(index)"
        >
          <IconMinusCircle class="h-5 w-5 text-red-500" />
        </button>

        <div class="grid grid-cols-12 gap-3">
          <div class="col-span-8 flex flex-col gap-1.5">
            <label class="text-xs font-medium text-gray-700">{{
              $t('profile.education.modal.achievement_name_label')
            }}</label>
            <PInputText
              v-model="item.name"
              :name="`achievements[${index}].name`"
              :placeholder="$t('profile.education.modal.achievement_name_placeholder')"
              class="w-full rounded-xl py-2.5 text-sm"
            />
          </div>
          <div class="col-span-4 flex flex-col gap-1.5">
            <label class="text-xs font-medium text-gray-700">{{
              $t('profile.education.modal.achievement_year_label')
            }}</label>
            <PInputText
              v-model="item.year"
              :name="`achievements[${index}].year`"
              :placeholder="$t('profile.education.modal.achievement_year_placeholder')"
              class="w-full rounded-xl py-2.5 text-sm"
              @keypress="isNumber"
            />
          </div>
        </div>

        <div class="flex flex-col gap-1.5">
          <label class="text-xs font-medium text-gray-700">{{ $t('profile.education.modal.description_label') }}</label>
          <PTextarea
            v-model="item.description"
            :name="`achievements[${index}].description`"
            :placeholder="$t('profile.education.modal.description_placeholder')"
            class="w-full rounded-xl py-2.5 text-sm"
            rows="2"
            auto-resize
          />
        </div>
      </div>
    </div>
    <div class="grid grid-cols-12 gap-3 sm:flex sm:justify-end">
      <PButton
        :label="$t('profile.personal_info.cancel')"
        outlined
        class="col-span-6 px-8"
        :disabled="loading.education"
        @click="$emit('update:visible', false)"
      />
      <PButton
        v-if="data?.id"
        type="button"
        :label="$t('profile.education.modal.delete')"
        severity="danger"
        class="col-span-6 px-8"
        :disabled="loading.education"
        @click="showModal.deleteEducation = true"
      />
      <PButton
        :label="$t('profile.personal_info.save')"
        class="px-8"
        type="submit"
        :loading="loading.education"
        :class="{ 'col-span-6': !data?.id, 'col-span-12': data?.id }"
      />
    </div>
  </PForm>
  <PagesProfileModalDeleteEducation
    v-model:visible="showModal.deleteEducation"
    :loading="loading.deleteEducation"
    @confirm="handleDelete"
  />
</template>
