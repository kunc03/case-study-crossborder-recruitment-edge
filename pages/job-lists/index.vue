<script setup lang="ts">
import { useJobListStore } from '@/stores/job-lists';
import JobCardSlider from '~/components/pages/job-lists/JobCardSlider.vue';
import OtherJobsList from '~/components/pages/job-lists/OtherJobsList.vue';

definePageMeta({
  layout: 'default',
});

// Public Job List page: the "Recommended" bucket (recommended = true) stays
// a slider; the "Other jobs" bucket (recommended = false) has its own
// search/filter/pagination UI and manages those *re*-fetches itself — see
// components/pages/job-lists/other-jobs-list.vue. Its very first (default,
// unfiltered) load is fetched from here instead — see the
// `job-lists:other-jobs-init` call below for why.
const jobListStore = useJobListStore();
const { recommendedJobs, otherJobs, loadingRecommended, loadingOther } = storeToRefs(jobListStore);

// `useAsyncData` instead of `onMounted`: `onMounted` never runs during SSR,
// which is exactly why the very first server-rendered HTML used to reflect
// the store's empty defaults instead of real data (fixed for now by
// defaulting `loadingRecommended`/`loadingOther` to `true`, but the more
// correct fix is fetching in a way SSR actually waits for). `useAsyncData`
// registers Vue's `onServerPrefetch` hook internally, so the server awaits
// this before sending HTML — without us needing to `await` it here
// ourselves, which would otherwise turn this page into an async component
// and delay creating `OtherJobsList` (and its own fetch below) until this
// one finishes, serializing two fetches that should stay parallel.
useAsyncData('job-lists:recommended', () => jobListStore.fetchRecommendedJobs());

// The "Other jobs" bucket's own first (default: no filters, sort=newest,
// page 1) load — moved here from other-jobs-list.vue's own useAsyncData
// call, which is where it used to live and worked, but was the confirmed
// cause of a real Vue SSR hydration bug: "Hydration node mismatch:
// rendered on server: {real element} - expected on client: Symbol(v-fgt)"
// on every fresh load of this page. Isolation testing (removing just that
// one useAsyncData call, nothing else) made the mismatch disappear —
// Nuxt/Vue's Suspense-based SSR does not appear to reliably support a
// `useAsyncData` call registered from a *nested*, non-page component the
// same way it supports one at the page level. `JobCardSlider` above never
// had this problem because it already follows this exact pattern: it gets
// its data via a prop from this page rather than fetching it itself.
// other-jobs-list.vue still owns (and calls) `fetchOtherJobs` itself for
// every LATER reload — search, filters, sort, paging — none of that
// changes; only this one first-load call moved.
useAsyncData('job-lists:other-jobs-init', () =>
  Promise.all([
    jobListStore.fetchIndustries(),
    jobListStore.fetchJobTitles(),
    jobListStore.fetchOtherJobs({ sortBy: 'newest', page: 1, limit: 10 }),
  ]),
);

// "No data added yet" state: shown only when the very first (unfiltered)
// load of BOTH buckets comes back empty — i.e. no jobs have been added to
// the system at all, as opposed to a search/filter on the "Other jobs" list
// simply matching nothing (that case already has its own empty state with a
// "reset filters" action inside other-jobs-list.vue and must keep working).
//
// We latch this in once, right after each bucket's *first* load finishes,
// and never re-evaluate it afterwards — so later refetches triggered by the
// visitor typing into the "Other jobs" filters can't flip the whole page
// back into this placeholder.
const showNoDataState = ref(false);
const hasCheckedRecommended = ref(false);
const hasCheckedOther = ref(false);

function finalizeNoDataCheck() {
  if (!hasCheckedRecommended.value || !hasCheckedOther.value) return;
  showNoDataState.value = recommendedJobs.value.length === 0 && otherJobs.value.length === 0;
}

// `loadingRecommended`/`loadingOther` live in the Pinia store, which
// `@pinia/nuxt` serializes into the SSR payload — so on client hydration
// they can arrive already resolved to `false` straight away, with no
// true->false *transition* left for a plain `watch` (below) to ever catch.
// Without this immediate check, `hasChecked*` would only ever latch during
// SSR's own first render and reset back to `false` on hydration (these are
// plain local refs, not store state), so a real visitor with a genuinely
// empty system would never see this placeholder — only the "Other Jobs"
// list's own smaller inline empty state. Checking the current value once
// up front handles that; the `watch` calls still cover a client-only mount
// where the fetch is genuinely still in flight.
function checkRecommendedLoaded() {
  if (!loadingRecommended.value && !hasCheckedRecommended.value) {
    hasCheckedRecommended.value = true;
    finalizeNoDataCheck();
  }
}

function checkOtherLoaded() {
  if (!loadingOther.value && !hasCheckedOther.value) {
    hasCheckedOther.value = true;
    finalizeNoDataCheck();
  }
}

checkRecommendedLoaded();
checkOtherLoaded();

watch(loadingRecommended, checkRecommendedLoaded);
watch(loadingOther, checkOtherLoaded);

// Recommended Jobs and Other Jobs fetch independently (see the comment on
// `useAsyncData('job-lists:recommended', ...)` above for why they're kept
// parallel rather than sequenced), so one can genuinely finish before the
// other. Left alone, each section would then reveal its real content the
// moment *it* is ready — which reads as a page loading inconsistently,
// half real content and half still a skeleton, rather than one coherent
// loading state. Passed to both `JobCardSlider` and `OtherJobsList` so
// each holds its own skeleton until BOTH are ready, then reveals together.
//
// `hasMounted` is the part that makes this SSR-hydration-safe. An earlier
// version of this gate computed `initialSyncReady` straight from
// `hasCheckedRecommended`/`hasCheckedOther` and passed that down directly —
// confirmed (via console: a real "Hydration node/class mismatch", SSR's
// skeleton class vs. the client's expected Carousel class) to disagree
// between SSR's render and the client's very first hydration pass. Root
// cause: this value depends on a *sibling* component's own async state
// (Other Jobs' `loadingOther`), and under Nuxt's Suspense-based SSR, a
// parent-computed value that reaches back into a child's resolution can
// settle in a different order server-side than in the client's single
// synchronous hydration walk — the same category of bug as the
// `initialLoadDone` attempt reverted earlier for this same page.
// `onMounted` never runs during SSR and hasn't fired yet during the
// client's first (hydration) render either, so gating on it forces that
// first render — server and client alike — to fall back to `true` (i.e.
// each section just uses its own loading state, the original unsynchronized
// behavior, which is what SSR already produces). Only from the SECOND
// client render onward (a plain reactive patch, not a hydration diff) does
// the real wait-for-both logic apply — exactly the window that matters for
// what was actually reported: a client-side route change from another page
// into /job-lists, which involves no SSR/hydration at all.
const hasMounted = ref(false);
onMounted(() => {
  hasMounted.value = true;
});

const initialSyncReady = computed(() => {
  if (!hasMounted.value) return true;
  return hasCheckedRecommended.value && hasCheckedOther.value;
});
</script>

<template>
  <div class="kb-employer-scope w-full bg-white">
    <JobCardSlider :jobs="recommendedJobs" :loading="loadingRecommended" :initial-sync-ready="initialSyncReady" />

    <!-- Hidden (not unmounted, so its own fetch keeps running) once we've
         confirmed there's no data at all — this also hides its "Filter by"
         sidebar, since filtering is meaningless with nothing to filter. -->
    <div v-show="!showNoDataState">
      <OtherJobsList :title="$t('job_lists.other_jobs_title')" :initial-sync-ready="initialSyncReady" />
    </div>

    <div
      v-if="showNoDataState"
      class="mx-auto flex min-h-[calc(100vh-70px)] max-w-[560px] flex-col items-center justify-center px-4 py-12 text-center lg:min-h-[calc(100vh-81px)]"
    >
      <div class="mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-[#E0FBFD]">
        <i class="pi pi-briefcase text-3xl text-[#00B4C5]"></i>
      </div>

      <h1 class="mb-3 text-2xl font-black tracking-[0.05em] text-neutral-900 sm:text-3xl">
        {{ $t('job_lists.title') }}
      </h1>

      <p class="mb-1 text-base font-bold text-[#00B4C5] sm:text-lg">
        {{ $t('job_lists.no_data_title') }}
      </p>

      <p class="max-w-[420px] text-sm text-neutral-500 sm:text-base">
        {{ $t('job_lists.no_data_desc') }}
      </p>
    </div>
  </div>
</template>
