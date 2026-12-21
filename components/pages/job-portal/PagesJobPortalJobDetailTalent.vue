<script setup lang="ts">
import { computed } from 'vue';

interface TalentSection {
  title?: string;
  applicationRequirement?: string;
  ageRange?: string;
  requiredSkill?: string;
  preferredSkill?: string;
  qualification?: string;
}

const props = defineProps<{
  talent?: TalentSection | null;
}>();

const { t } = useI18n();

const fields = computed(() => {
  if (!props.talent) return [];

  return [
    {
      label: t('job_portal.detail.talent_fields.application_requirement'),
      value: props.talent.applicationRequirement,
    },
    {
      label: t('job_portal.detail.talent_fields.age'),
      value: props.talent.ageRange,
    },
    {
      label: t('job_portal.detail.talent_fields.required_skill'),
      value: props.talent.requiredSkill,
    },
    {
      label: t('job_portal.detail.talent_fields.preferred_skill'),
      value: props.talent.preferredSkill,
    },
    {
      label: t('job_portal.detail.talent_fields.qualification'),
      value: props.talent.qualification,
    },
  ].filter((field) => field.value && field.value.trim());
});
</script>

<template>
  <section
    v-if="fields.length"
    id="talent-we-are-looking-for"
    class="flex flex-col gap-6 rounded-2xl bg-[#F8F9FA] px-4 pt-6 pb-6 text-gray-800 lg:px-8"
  >
    <h2 class="text-primary-500 text-2xl font-semibold">{{ $t('job_portal.detail.sections.talent') }}</h2>
    <div class="space-y-6">
      <div
        v-for="field in fields"
        :key="field.label"
        class="grid gap-4 border-b border-gray-200 pb-6 last:border-b-0 last:pb-0 md:grid-cols-[200px_1fr]"
      >
        <div class="flex-shrink-0">
          <p class="text-sm font-semibold text-gray-900">{{ field.label }}</p>
        </div>
        <div class="space-y-3 text-sm leading-relaxed text-gray-700">
          <p v-for="paragraph in field.value?.split('\n\n') || []" :key="paragraph">
            {{ paragraph }}
          </p>
        </div>
      </div>
    </div>
  </section>
</template>
