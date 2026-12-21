<script setup lang="ts">
// Left-hand filter sidebar for the public "Other Jobs" list, per spec:
// exactly three filters — Search, Industry, Job Title — usable together.

const props = withDefaults(
  defineProps<{
    industries?: string[];
    jobTitles?: string[];
  }>(),
  {
    industries: () => [],
    jobTitles: () => [],
  },
);

const keyword = defineModel<string>('keyword', { default: '' });
const industry = defineModel<string | null>('industry', { default: null });
const jobTitle = defineModel<string | null>('jobTitle', { default: null });

const industryOptions = computed(() => props.industries.map((value) => ({ label: value, value })));

const jobTitleOptions = computed(() => props.jobTitles.map((value) => ({ label: value, value })));
</script>

<template>
  <!-- Sticky only from lg up, where the filter sits beside the (taller,
       scrollable-with-the-page) card list. `top` is GlobalHeader's own
       sticky height (81px at lg) plus a 16px gap, so the panel settles just
       below it with breathing room instead of touching the header's edge.
       Below lg the layout stacks the filter above the cards, so it just
       scrolls normally. -->
  <aside class="w-full shrink-0 lg:sticky lg:top-[97px] lg:w-[264px] lg:self-start">
    <div class="rounded-xl bg-white p-5 shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
      <div class="mb-5 flex items-center gap-2 border-b border-neutral-100 pb-4">
        <i class="pi pi-sliders-h text-sm text-[#00B4C5]"></i>
        <h3 class="text-base font-bold text-neutral-900">
          {{ $t('job_lists.filter_by') }}
        </h3>
      </div>

      <div class="flex flex-col gap-5">
        <!-- 1. Search (Job Title / Title, case-insensitive) -->
        <div class="relative">
          <i class="pi pi-search absolute top-1/2 left-3.5 -translate-y-1/2 text-xs text-neutral-400"></i>
          <PInputText
            v-model="keyword"
            :placeholder="$t('job_lists.search_keywords')"
            class="h-10 w-full rounded-lg !bg-neutral-50 !pl-9 text-sm"
          />
        </div>

        <!-- 2. Industry Filter -->
        <div>
          <p class="mb-2 flex items-center gap-1.5 text-[11px] font-bold tracking-wide text-neutral-400 uppercase">
            <i class="pi pi-briefcase text-[11px]"></i>
            {{ $t('job_lists.industry') }}
          </p>
          <PSelect
            v-model="industry"
            :options="industryOptions"
            option-label="label"
            option-value="value"
            show-clear
            :empty-message="$t('job_lists.no_options_available')"
            :placeholder="$t('job_lists.all_industries')"
            class="h-10 w-full"
            overlay-class="kb-employer-scope kb-employer-select-overlay"
          />
        </div>

        <!-- 3. Job Title Filter -->
        <div>
          <p class="mb-2 flex items-center gap-1.5 text-[11px] font-bold tracking-wide text-neutral-400 uppercase">
            <i class="pi pi-tag text-[11px]"></i>
            {{ $t('job_lists.job_title') }}
          </p>
          <PSelect
            v-model="jobTitle"
            :options="jobTitleOptions"
            option-label="label"
            option-value="value"
            show-clear
            filter
            :empty-filter-message="$t('job_lists.no_job_title_filter_results')"
            :empty-message="$t('job_lists.no_options_available')"
            :placeholder="$t('job_lists.all_job_titles')"
            class="h-10 w-full"
            overlay-class="kb-employer-scope kb-employer-select-overlay"
          />
        </div>
      </div>
    </div>
  </aside>
</template>

<style scoped>
/* PrimeVue Select sizes itself from its label's padding; match the
   40px (h-10) height set on the trigger above instead of the default. */
:deep(.p-select-label) {
  display: flex;
  align-items: center;
  padding-top: 0;
  padding-bottom: 0;
}
</style>
