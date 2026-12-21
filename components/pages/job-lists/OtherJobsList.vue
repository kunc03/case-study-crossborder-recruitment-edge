<script setup lang="ts">
import { useJobListStore } from '@/stores/job-lists';
import JobCard from './JobCard.vue';
import JobCardSkeleton from './JobCardSkeleton.vue';
import OtherJobsFilter from './OtherJobsFilter.vue';

const props = withDefaults(
  defineProps<{
    title?: string;
    // Whether the *other* independently-loading section on this page (the
    // Recommended Jobs carousel) has also finished its first load. Defaults
    // to `true` so this component works standalone if ever reused — see the
    // `showSkeleton` comment below.
    initialSyncReady?: boolean;
  }>(),
  { initialSyncReady: true },
);

const { t } = useI18n();

const jobListStore = useJobListStore();
const { otherJobs, otherTotal, loadingOther, industries, jobTitles } = storeToRefs(jobListStore);

// --- Filters ---------------------------------------------------------
// The spec's three filters — Search, Industry and Job Title — usable
// together, plus the Popular/Newest/Recommended sort.
const keyword = ref('');
const industry = ref<string | null>(null);
const jobTitle = ref<string | null>(null);
const sortBy = ref<'newest' | 'popular' | 'recommended'>('newest');

const page = ref(1);
const limit = 10;

const hasActiveFilters = computed(() => !!(keyword.value || industry.value || jobTitle.value));

const sortOptions = computed(() => [
  // Popular hidden for now — there's no real filter/metric backing it yet
  // (it sorts by `recruitment_count`, which isn't populated/exposed
  // anywhere in the job-posting flow). Re-enable once that's wired up.
  // { value: 'popular' as const, label: t('job_lists.sort_popular') },
  { value: 'newest' as const, label: t('job_lists.sort_newest') },
  // { value: 'recommended' as const, label: t('job_lists.sort_recommended') },
]);

// Same "don't let the skeleton flash" guard as job-card-slider.vue — see
// composables/useMinLoadingDuration.ts. Matters most right here: navigating
// to /job-lists from another page (client-side, no SSR this time) can have
// this list's initial fetch resolve fast enough that the skeleton below
// would otherwise be on screen for a single frame.
const ownSkeletonMinDuration = useMinLoadingDuration(loadingOther);

// This list and the Recommended Jobs carousel above it fetch independently,
// so left on their own they can finish at different real moments — one
// section already showing real cards while the other is still a skeleton
// (reported as "skeleton yang tidak konsisten": half the page loaded,
// half still spinning). On the very first load only, hold this section's
// reveal until `initialSyncReady` says the carousel is ready too, so both
// flip to real content together. `initialSyncReady` latches permanently
// true after that first load (see pages/job-lists/index.vue), so every
// later reload here — typing a search, changing a filter, paging — is
// completely unaffected and stays exactly as snappy as before.
const showSkeleton = computed(() => ownSkeletonMinDuration.value || !props.initialSyncReady);

function load() {
  const filters = {
    keyword: keyword.value || undefined,
    industry: industry.value || undefined,
    jobTitle: jobTitle.value || undefined,
    sortBy: sortBy.value,
    page: page.value,
    limit,
  };
  return jobListStore.fetchOtherJobs(filters);
}

// Keyword search is debounced so we don't re-query on every keystroke;
// every other filter (select/sort) applies immediately.
let debounceTimer: ReturnType<typeof setTimeout> | undefined;
watch(keyword, () => {
  page.value = 1;
  clearTimeout(debounceTimer);
  debounceTimer = setTimeout(load, 400);
});

watch([industry, jobTitle, sortBy], () => {
  page.value = 1;
  load();
});

watch(page, load);

// The very first (unfiltered) load of this list — industries, job titles,
// and page 1 of "other" jobs — is fetched by the PARENT (see the
// `job-lists:other-jobs-init` useAsyncData call in pages/job-lists/
// index.vue), not here, even though this component owns the filter/search/
// pagination state that later reloads depend on. This used to be a
// `useAsyncData` call right here instead, which worked, but was found (via
// isolation testing: removing just this call — and nothing else — made the
// symptom disappear) to be the actual cause of a real Vue SSR hydration
// bug: "Hydration node mismatch: rendered on server: {real element} -
// expected on client: Symbol(v-fgt)" on every fresh load of this page.
// Nuxt/Vue's Suspense-based SSR appears not to reliably support a
// `useAsyncData` call registered from a *nested*, non-page component the
// same way it supports one at the page level — `JobCardSlider` (which gets
// its data via a prop from the page instead of fetching it itself) never
// had this problem, which is the same pattern followed here now. Every
// LATER reload — typing a search, changing a filter, changing sort, paging
// — is unaffected: those still call `load()` below, straight from this
// component's own `watch()`s, entirely client-side.
function onPageChange(event: { page: number }) {
  // PPaginator pages are 0-indexed.
  page.value = event.page + 1;
}

// Empty state: let the visitor clear every filter in one click and see the
// full "other jobs" list again, per the spec's empty-state requirement.
function resetFilters() {
  keyword.value = '';
  industry.value = null;
  jobTitle.value = null;
  page.value = 1;
  load();
}

const shownRangeLabel = computed(() => {
  if (otherTotal.value === 0) return '0';
  const from = (page.value - 1) * limit + 1;
  const to = Math.min(page.value * limit, otherTotal.value);
  return from === to ? `${from}` : `${from}-${to}`;
});
</script>

<template>
  <section class="w-full pb-6 md:pb-10">
    <div class="mx-auto max-w-[1120px] px-4 sm:px-6 lg:px-8">
      <div class="flex flex-col gap-6 lg:flex-row lg:items-start">
        <OtherJobsFilter
          v-model:keyword="keyword"
          v-model:industry="industry"
          v-model:job-title="jobTitle"
          :industries="industries"
          :job-titles="jobTitles"
        />

        <div class="min-w-0 flex-1">
          <!-- Count + sort tabs -->
          <div class="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-neutral-200 pb-3">
            <p class="text-sm font-medium text-neutral-500">
              {{ shownRangeLabel }}/{{ otherTotal.toLocaleString() }}
              {{ $t('job_lists.job_posts_label') }}
            </p>

            <div class="flex items-center gap-5 text-sm">
              <button
                v-for="opt in sortOptions"
                :key="opt.value"
                type="button"
                class="relative pb-1 font-bold transition-colors"
                :class="sortBy === opt.value ? 'text-neutral-900' : 'text-neutral-400 hover:text-neutral-600'"
                @click="sortBy = opt.value"
              >
                {{ opt.label }}
                <span
                  v-if="sortBy === opt.value"
                  class="absolute inset-x-0 -bottom-[1px] h-[2px] rounded-full bg-neutral-900"
                ></span>
              </button>
            </div>
          </div>

          <!-- Loading skeleton, shaped like the real cards below (same
               image ratio, padding and divider) so nothing jumps once the
               real data arrives. Gated on `showSkeleton` (a minimum-
               display-time wrapper around `loadingOther`) rather than the
               raw loading flag, so a fetch that resolves near-instantly —
               e.g. arriving via a client-side route change rather than a
               fresh SSR load — can't flash it for a single frame.

               Note: this used to be wrapped in <Transition name="job-fade"
               mode="out-in"> for a crossfade, but that broke SSR hydration
               on a fresh page load (see job-card-slider.vue for the full
               explanation — same root cause, same fix: removed). -->
          <div v-if="showSkeleton" class="flex flex-col">
            <JobCardSkeleton v-for="i in 3" :key="i" variant="list" />
          </div>

          <!-- Empty state -->
          <div
            v-else-if="otherJobs.length === 0"
            class="flex flex-col items-center justify-center gap-4 rounded-lg border border-dashed border-neutral-200 py-20 text-center"
          >
            <div class="flex h-16 w-16 items-center justify-center rounded-full bg-neutral-50">
              <i class="pi pi-search text-3xl text-neutral-300"></i>
            </div>
            <p class="text-base font-medium text-neutral-600">
              {{ $t('job_lists.no_results') }}
            </p>
            <button
              v-if="hasActiveFilters"
              type="button"
              class="mt-1 text-sm font-semibold text-[#00B4C5] hover:text-[#0099a2]"
              @click="resetFilters"
            >
              {{ $t('job_lists.reset_filters') }}
            </button>
          </div>

          <!-- Job cards, one per row. Each card already supplies its own
               top/bottom breathing room (p-3 sm:p-4) plus the divider line
               at its bottom edge, so the list itself adds no extra gap —
               stacking with a gap here on top of that padding doubled up
               the space between rows far more than the divider look calls
               for. -->
          <div v-else class="flex flex-col">
            <JobCard v-for="job in otherJobs" :key="job.id" :job="job" />
          </div>

          <PPaginator
            v-if="otherTotal > limit"
            :rows="limit"
            :total-records="otherTotal"
            :first="(page - 1) * limit"
            class="mt-6"
            @page="onPageChange"
          />
        </div>
      </div>
    </div>
  </section>
</template>
