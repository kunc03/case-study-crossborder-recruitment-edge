<script setup lang="ts">
import { computed } from 'vue';

interface WorkingCondition {
  salaryRange?: string;
  salaryDescription?: string;
  workEnvironment?: string;
  workEnvironmentTags?: string[];
  transferPossibility?: string;
  workingHours?: string[];
  workingHoursDesc?: string;
  benefitsDescription?: string;
  benefitsTags?: string[];
  holidayLeave?: string;
  holidayLeaveTags?: string[];
}

const props = defineProps<{
  condition?: WorkingCondition | null;
}>();

const formatTime = (value?: string) => {
  if (!value) return '';
  return value.substring(0, 5);
};

const { t } = useI18n();

const sections = computed(() => {
  if (!props.condition) return [];
  const c = props.condition;

  type SectionData = {
    title: string;
    body: string;
    tags: string[];
    isSalary: boolean;
  };

  const sectionsData: SectionData[] = [];

  const addSection = (title: string, body: string, tags: string[] = [], isSalary = false) => {
    if (!body || !body.trim()) return;
    sectionsData.push({ title, body, tags, isSalary });
  };

  // Salary section with special flag
  let salaryBody = '';
  if (c.salaryRange) salaryBody += c.salaryRange;
  if (c.salaryDescription) {
    salaryBody += salaryBody ? '\n\n' + c.salaryDescription : c.salaryDescription;
  }
  addSection(t('job_portal.detail.condition_fields.salary'), salaryBody, [], true);

  const envTags = c.workEnvironmentTags || [];
  addSection(t('job_portal.detail.condition_fields.work_environment'), c.workEnvironment || '', envTags);

  addSection(t('job_portal.detail.condition_fields.transfer_possibility'), c.transferPossibility || '');

  addSection(t('job_portal.detail.condition_fields.working_hours'), c.workingHoursDesc || '', c.workingHours || []);

  addSection(t('job_portal.detail.condition_fields.benefits'), c.benefitsDescription || '', c.benefitsTags || []);

  addSection(t('job_portal.detail.condition_fields.holiday_leave'), c.holidayLeave || '', c.holidayLeaveTags || []);

  return sectionsData;
});
</script>

<template>
  <section
    v-if="sections.length"
    id="working-condition"
    class="flex flex-col gap-6 rounded-2xl bg-[#F8F9FA] px-4 pt-6 pb-6 text-gray-800 lg:px-8"
  >
    <h2 class="text-primary-500 text-2xl font-semibold">{{ $t('job_portal.detail.sections.working_condition') }}</h2>
    <div class="space-y-6">
      <div
        v-for="section in sections"
        :key="section.title"
        class="grid gap-4 border-b border-gray-200 pb-6 last:border-b-0 last:pb-0 md:grid-cols-[200px_1fr]"
      >
        <div class="flex-shrink-0">
          <p class="text-sm font-semibold text-gray-900">{{ section.title }}</p>
        </div>
        <div class="space-y-3">
          <div v-if="section.tags && section.tags.length" class="flex flex-wrap gap-2">
            <span
              v-for="tag in section.tags"
              :key="tag"
              class="rounded-lg bg-neutral-100 px-3 py-1 text-xs font-semibold tracking-wide text-gray-600"
            >
              {{ tag }}
            </span>
          </div>
          <div class="space-y-3 text-sm leading-relaxed text-gray-700">
            <template v-if="section.isSalary">
              <!-- Special styling for salary section -->
              <p
                v-for="(paragraph, idx) in section.body.split('\n\n')"
                :key="paragraph"
                :class="idx === 0 && condition?.salaryRange ? 'text-primary-500 font-semibold' : ''"
              >
                {{ paragraph }}
              </p>
            </template>
            <template v-else>
              <!-- Regular styling for other sections -->
              <p v-for="paragraph in section.body.split('\n\n')" :key="paragraph">
                {{ paragraph }}
              </p>
            </template>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>
