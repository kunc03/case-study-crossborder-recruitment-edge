<script setup lang="ts">
import type { Swiper as SwiperClass } from 'swiper';
import type { CompanyJob } from '~/types/job-lists';
import { Swiper, SwiperSlide } from 'swiper/vue';
import { Autoplay } from 'swiper/modules';
import 'swiper/css';
import JobCard from './JobCard.vue';
import JobCardSkeleton from './JobCardSkeleton.vue';

const props = withDefaults(
  defineProps<{
    jobs?: CompanyJob[];
    title?: string;
    loading?: boolean;
    // Whether the *other* independently-loading section on this page (the
    // Other Jobs list) has also finished its first load. Defaults to `true`
    // so this component works standalone if ever reused elsewhere — see the
    // `showSkeleton` comment below for why this exists.
    initialSyncReady?: boolean;
  }>(),
  {
    jobs: () => [],
    loading: false,
    initialSyncReady: true,
  },
);

// Fixed count rather than tied to the current slides-per-view — the
// carousel's own responsive breakpoints only take effect once it mounts, so
// a static grid (1/2/3 columns by breakpoint, matching those same
// breakpoints) is what renders during loading, before there's any real data
// to size a Swiper around.
const SKELETON_COUNT = 3;

// Visual slide width is set directly via Tailwind classes on SwiperSlide
// below (`!w-full sm:!w-1/2 lg:!w-1/3`) rather than left for Swiper to size
// itself — CSS media queries are already correct on first paint, so there's
// no window before Swiper mounts and measures where slides render unsized
// (the FOUC where cards briefly go full-width/oversized).
//
// Swiper is still told the matching numeric `slidesPerView` (1, via the
// `breakpoints` below for 2/3) rather than `slidesPerView: "auto"`. It used
// to be "auto" so Swiper would just read the CSS width instead of computing
// its own — but with `loop: true`, Swiper's loop math (how many slides to
// prepend/append, and the "is there enough to loop" check) needs a real
// number for slidesPerView; with "auto" it has to derive one itself via
// DOM measurement, and if that measurement lands awkwardly (e.g. right
// after Nuxt hydration, before layout has settled) Swiper can compute zero
// scrollable distance and gets stuck reporting `isBeginning`/`isEnd` as
// both true — which is what made the prev/next buttons render as
// permanently disabled even though `loop` was on. Giving it explicit
// breakpoint numbers instead removes that guesswork; the Tailwind classes
// still win visually (they're `!important`), so nothing changes on screen.

// 3 is the desktop breakpoint's slides-per-view, so 3 or fewer jobs always
// fit in a single page there — nothing to page through, so the prev/next
// arrows would just sit around always at the boundary. Hide them outright
// instead.
const showNavigators = computed(() => props.jobs.length > 3);

// Swiper itself only decodes/paints slide images as they're needed, but the
// PrimeVue Carousel this replaced used to leave a "blank card" flashing in
// on drag because a never-shown card's <img> hadn't finished decoding by
// the time it suddenly needed to paint. Preloading every job's image up
// front removes that race regardless of which carousel implementation is
// doing the scrolling, so it's kept here too.
//
// Only jobs with a real `image_banner` need this: a job without one renders
// JobCard's `GlobalImageNotFound` placeholder instead, which is an inline
// SVG with nothing to fetch or decode, so there's no race to guard against.
function preloadCardImages(jobs: CompanyJob[]) {
  if (!import.meta.client) return;
  for (const job of jobs) {
    if (!job.image_banner) continue;
    const image = new Image();
    image.src = job.image_banner;
    image.decode?.().catch(() => {
      // Decoding can fail (e.g. a 404'd banner) — the <img> in JobCard
      // will show its own broken-image state; nothing more to do here.
    });
  }
}

watch(() => props.jobs, preloadCardImages, { immediate: true });

// Guards the skeleton's minimum on-screen time so a fast (e.g. cached, on
// a client-side route change) fetch doesn't just flash it — see
// composables/useMinLoadingDuration.ts for the full rationale.
const ownSkeletonMinDuration = useMinLoadingDuration(toRef(props, 'loading'));

// This section and Other Jobs below it fetch independently, so left on
// their own they can (and did — reported as "skeleton yang tidak
// konsisten") finish at different real moments: one section already
// showing real cards while the other is still a skeleton, which reads as a
// half-loaded, disjointed page rather than one coherent loading state. On
// the very first load only, hold this section's reveal until
// `initialSyncReady` says the OTHER section is ready too, so both flip to
// real content together. `initialSyncReady` latches permanently true after
// that first load (see pages/job-lists/index.vue), so it never affects
// this section again afterwards — moot anyway, since this carousel has no
// later reloads of its own.
const showSkeleton = computed(() => ownSkeletonMinDuration.value || !props.initialSyncReady);

// --- Swiper nav state ---------------------------------------------------
//
// Everything the PrimeVue version needed hand-written drag code for — the
// cards actually following the pointer mid-drag, a rubber-band edge limit,
// clamping the drag to what release would land on, and swallowing the
// click that a drag shouldn't also trigger — is native Swiper behavior:
// `simulateTouch` (on by default) treats a mouse drag as a touch swipe, and
// `preventClicks`/`preventClicksPropagation` (also on by default) already
// stop a drag from firing the card's own click-to-navigate underneath it.
// None of that custom code needs to exist here anymore.
const swiperInstance = shallowRef<SwiperClass | null>(null);
const isBeginning = ref(true);
const isEnd = ref(false);

function onSwiperReady(swiper: SwiperClass) {
  swiperInstance.value = swiper;
  syncNavState();
}

function syncNavState() {
  const swiper = swiperInstance.value;
  if (!swiper) return;
  isBeginning.value = swiper.isBeginning;
  isEnd.value = swiper.isEnd;
}

// These buttons are deliberately never given a native `disabled` attribute —
// Chromium excludes disabled form controls from hit testing, so a click
// that visually lands on one falls through to whatever sits behind it
// (here, a job card link) and triggers navigation by mistake. They're
// styled as visually disabled via `isBeginning`/`isEnd` instead;
// `slidePrev`/`slideNext` already no-op at the real boundary on their own,
// so nothing else needs to guard against a click landing on one.
function goPrev() {
  swiperInstance.value?.slidePrev();
}

function goNext() {
  swiperInstance.value?.slideNext();
}
</script>

<template>
  <section v-if="showSkeleton || jobs.length > 0" class="w-full pb-6 md:pb-10">
    <h2 v-if="title" class="mb-6 px-4 text-xl font-black tracking-wider text-neutral-900 sm:px-6 sm:text-2xl lg:px-8">
      {{ title }}
    </h2>

    <!-- Loading skeleton: a static responsive grid matching the carousel's
         own breakpoints (3 / 2 / 1 visible), since the interactive Swiper
         below needs real `jobs` to size itself around. Gated on
         `showSkeleton` (see composables/useMinLoadingDuration.ts), not the
         raw `loading` prop, so it can't flash for a single frame when the
         fetch resolves near-instantly. -->
    <div v-if="showSkeleton" class="grid grid-cols-1 gap-3 px-4 sm:grid-cols-2 sm:px-6 lg:grid-cols-3 lg:px-8">
      <JobCardSkeleton v-for="i in SKELETON_COUNT" :key="i" variant="featured" />
    </div>

    <!-- 1–2 jobs: skip the Swiper entirely. Its slots are sized as a
         fraction of the current breakpoint's slides-per-view (3 / 2 / 1)
         regardless of how many jobs actually exist, so a single job would
         end up stretched to fill a whole slot's width. Laying the card(s)
         out directly here instead gives them a fixed, sensible width and
         centers them as a group, matching what a lone "featured" card
         should look like. -->
    <div
      v-else-if="jobs.length <= 2"
      class="mx-auto flex max-w-280 flex-wrap items-stretch justify-center gap-4 px-4 sm:px-6 lg:px-8"
    >
      <div v-for="job in jobs" :key="job.id" class="w-full sm:w-90">
        <JobCard :job="job" variant="featured" />
      </div>
    </div>

    <div v-else class="relative">
      <!-- Autoplay: advances every 5s and loops back to the first slide at
           the end (`loop: true`) rather than stopping dead on the last one.
           `disableOnInteraction: false` means a manual drag/arrow-click only
           pauses the timer, not kills it — autoplay resumes on its own
           after the interaction instead of requiring a page reload.
           `pauseOnMouseEnter` additionally holds it while a pointer is
           hovering the carousel, so it doesn't fight someone reading a
           card.

           `slidesPerView`/`breakpoints` give Swiper the same numeric 1/2/3
           steps the Tailwind width classes below already render (see the
           comment above `SKELETON_COUNT`) — needed so its loop math has a
           real number to work with instead of measuring "auto" itself (see
           that same comment for why "auto" was the actual cause of the
           prev/next buttons getting stuck looking disabled).
           `loopAdditionalSlides` pads the loop's internal prepend/append
           buffer by one extra slide on each side, so the "not enough
           slides to loop" edge case doesn't reappear right at the
           `showNavigators` boundary (4 jobs — one more than the desktop
           slidesPerView of 3).

           No `watch-overflow` here: `showNavigators` below (and the
           `jobs.length <= 2` branch above) already keep this carousel from
           ever rendering when there isn't enough content to page through,
           so Swiper's own overflow lock would be redundant — and, per the
           `isBeginning`/`isEnd` bug above, an extra source of exactly this
           kind of "sliding gets stuck" state to debug. -->
      <Swiper
        :slides-per-view="1"
        :breakpoints="{ 640: { slidesPerView: 2 }, 1024: { slidesPerView: 3 } }"
        :modules="[Autoplay]"
        :loop="true"
        :loop-additional-slides="1"
        :autoplay="{ delay: 5000, disableOnInteraction: false, pauseOnMouseEnter: true }"
        :speed="500"
        :grab-cursor="true"
        @swiper="onSwiperReady"
        @slide-change="syncNavState"
        @reach-beginning="syncNavState"
        @reach-end="syncNavState"
        @resize="syncNavState"
        @breakpoint="syncNavState"
      >
        <SwiperSlide v-for="job in jobs" :key="job.id" class="!w-full sm:!w-1/2 lg:!w-1/3">
          <div class="job-card-slide h-full px-1.5 py-3">
            <JobCard :job="job" variant="featured" />
          </div>
        </SwiperSlide>
      </Swiper>

      <!-- Hidden below `sm`: on mobile the carousel is already one full-width
           card per view (see the `!w-full sm:!w-1/2 lg:!w-1/3` slide widths
           above), so paging happens by swiping the card itself — the
           overlaid arrow buttons only added clutter on top of touch
           content there. They still render (`hidden sm:flex`, not
           `v-if`/`v-show` toggled by viewport) so no extra breakpoint logic
           is needed beyond Tailwind's own responsive classes. -->
      <button
        v-if="showNavigators"
        type="button"
        aria-label="Previous"
        class="absolute top-1/2 left-2 z-10 hidden h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-neutral-900 text-white shadow-md transition-opacity sm:left-3 sm:flex"
        :class="isBeginning ? 'pointer-events-none opacity-40' : 'hover:bg-neutral-700'"
        @click="goPrev"
      >
        <i class="pi pi-chevron-left text-sm"></i>
      </button>

      <button
        v-if="showNavigators"
        type="button"
        aria-label="Next"
        class="absolute top-1/2 right-2 z-10 hidden h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-neutral-900 text-white shadow-md transition-opacity sm:right-3 sm:flex"
        :class="isEnd ? 'pointer-events-none opacity-40' : 'hover:bg-neutral-700'"
        @click="goNext"
      >
        <i class="pi pi-chevron-right text-sm"></i>
      </button>
    </div>
  </section>
</template>
