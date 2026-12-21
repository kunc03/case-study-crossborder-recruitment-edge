<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue';
import { storeToRefs } from 'pinia';
import IconBookmark from '@/components/icon/Bookmark.vue';
import IconShare from '@/components/icon/Share.vue';
import { PAGE } from '~/types/auth';
import { useAuthStore } from '~/stores/auth';
import { useJobStore } from '~/stores/job';
import { usePermission } from '~/composables/usePermission';

interface Job {
  id?: string | string[] | number;
  title: string;
  company: string;
  location: string;
  salary: string;
  type: string;
  postedDate: string;
  image: string;
  salaryRange?: { range: string };
  japaneseLevel?: string;
  placeOfWork?: string;
  visaType?: string;
  contract?: string;
}

const props = defineProps<{
  job: Job;
  galleryCount?: number;
  companyLogo?: string;
  galleryImages?: string[];
}>();

const authStore = useAuthStore();
const jobStore = useJobStore();
const { isAuthenticated, user } = storeToRefs(authStore);
const { can } = usePermission();

const carouselImages = computed(() => {
  if (props.galleryImages && props.galleryImages.length > 0) {
    return props.galleryImages;
  }
  return [props.job.image];
});

const galleryIndicators = computed(() => {
  const count = props.galleryCount ?? carouselImages.value.length;
  return Array.from({ length: Math.max(count, 3) }, (_, index) => index);
});

const activeSlide = ref(0);

const goToSlide = (index: number) => {
  if (index < 0) {
    activeSlide.value = carouselImages.value.length - 1;
    return;
  }
  if (index >= carouselImages.value.length) {
    activeSlide.value = 0;
    return;
  }
  activeSlide.value = index;
};

let autoSlideInterval: ReturnType<typeof setInterval> | null = null;

const startAutoSlide = () => {
  stopAutoSlide();
  autoSlideInterval = setInterval(() => {
    nextSlide();
  }, 3000);
};

const stopAutoSlide = () => {
  if (autoSlideInterval) {
    clearInterval(autoSlideInterval);
    autoSlideInterval = null;
  }
};

const nextSlide = () => {
  goToSlide((activeSlide.value + 1) % carouselImages.value.length);
};

const prevSlide = () => {
  goToSlide((activeSlide.value - 1 + carouselImages.value.length) % carouselImages.value.length);
};

const isBookmarked = computed(() => {
  const jobId = props.job.id?.toString();
  return jobId ? jobStore.isJobArchived(jobId) : false;
});

const toggleBookmark = async () => {
  if (!isAuthenticated.value) {
    authStore.showModal(PAGE.LOGIN);
    return;
  }

  const jobId = props.job.id?.toString();
  const userId = user.value?.id as string;
  if (jobId && userId) {
    await jobStore.toggleArchiveJob(jobId, userId);
  }
};

const shareJob = () => {
  console.log('Share job');
};

onMounted(async () => {
  startAutoSlide();
  // Fetch archived jobs if user is authenticated
  if (isAuthenticated.value && user.value?.id) {
    await jobStore.fetchArchivedJobs(user.value.id as string);
  }
});

onUnmounted(() => {
  stopAutoSlide();
});

watch(carouselImages, () => {
  activeSlide.value = 0;
  startAutoSlide();
});

const modalImage = ref(false);
const openModal = () => {
  modalImage.value = true;
};

const emit = defineEmits(['apply']);

const applyNow = () => {
  emit('apply');
};
</script>

<template>
  <section class="flex flex-col gap-6">
    <!-- Desktop Layout -->
    <div class="hidden items-start justify-between gap-4 lg:flex">
      <div class="flex-1">
        <h1 class="text-2xl font-bold text-gray-900 lg:text-3xl">{{ job.title }}</h1>
        <div class="mt-3 flex items-center gap-3 text-sm">
          <div
            class="flex h-8 w-8 items-center justify-center overflow-hidden rounded-full border border-gray-200 bg-gray-100"
          >
            <img v-if="companyLogo" :src="companyLogo" :alt="job.company" class="h-full w-full object-contain" />
            <span v-else class="text-base font-semibold text-gray-600">{{ job.company.charAt(0) }}</span>
          </div>
          <div>
            <p class="text-sm font-semibold text-gray-800">{{ job.company }}</p>
          </div>
        </div>
      </div>
      <div class="flex items-center gap-2">
        <button
          class="hover:text-primary-500 flex h-10 w-10 items-center justify-center rounded-full text-gray-600 transition"
          aria-label="Share job"
          @click="shareJob"
        >
          <IconShare class="h-7 w-7" />
        </button>
        <button
          :class="[
            'flex h-10 w-10 items-center justify-center rounded-full transition-colors',
            isBookmarked ? 'text-primary-500' : 'hover:text-primary-500 text-gray-600',
          ]"
          :aria-label="isBookmarked ? 'Remove bookmark' : 'Add bookmark'"
          @click="toggleBookmark"
        >
          <IconBookmark class="h-7 w-7" :class="{ 'fill-current': isBookmarked }" />
        </button>
        <button
          v-if="!isAuthenticated || can('job_application_add')"
          class="bg-primary-600 hover:bg-primary-700 flex cursor-pointer items-center rounded-lg px-6 py-3 text-sm font-semibold text-white transition"
          @click="applyNow"
        >
          {{ $t('job_portal.detail.apply_now') }}
        </button>
        <button
          v-if="!isAuthenticated"
          class="border-primary-600 text-primary-600 hover:bg-primary-50 flex cursor-pointer items-center rounded-lg border bg-white px-6 py-3 text-sm font-semibold transition"
          @click="authStore.showModal(PAGE.LOGIN)"
        >
          {{ $t('header.login') }}
        </button>
      </div>
    </div>

    <!-- Mobile Layout -->
    <div class="flex flex-col gap-4 lg:hidden">
      <!-- Job Title & Company -->
      <div>
        <h1 class="text-2xl font-bold text-gray-900">{{ job.title }}</h1>
        <div class="mt-3 flex items-center gap-3 text-sm">
          <div
            class="flex h-8 w-8 items-center justify-center overflow-hidden rounded-full border border-gray-200 bg-gray-100"
          >
            <img v-if="companyLogo" :src="companyLogo" :alt="job.company" class="h-full w-full object-contain" />
            <span v-else class="text-base font-semibold text-gray-600">{{ job.company.charAt(0) }}</span>
          </div>
          <div>
            <p class="text-sm font-semibold text-gray-800">{{ job.company }}</p>
          </div>
        </div>
      </div>

      <!-- Mobile Actions: Share, Bookmark, Apply Now -->
      <div class="flex items-center gap-2">
        <button
          class="hover:text-primary-500 flex h-10 w-10 items-center justify-center text-gray-600 transition"
          aria-label="Share job"
          @click="shareJob"
        >
          <IconShare class="h-6 w-6" />
        </button>
        <button
          :class="[
            'flex h-10 w-10 items-center justify-center transition-colors',
            isBookmarked ? 'text-primary-500' : 'hover:text-primary-500 text-gray-600',
          ]"
          :aria-label="isBookmarked ? 'Remove bookmark' : 'Add bookmark'"
          @click="toggleBookmark"
        >
          <IconBookmark class="h-6 w-6" :class="{ 'fill-current': isBookmarked }" />
        </button>
        <button
          v-if="!isAuthenticated || can('job_application_add')"
          class="bg-primary-500 hover:bg-primary-600 ml-auto flex cursor-pointer items-center justify-center rounded-lg px-8 py-2.5 text-sm font-semibold text-white transition"
          @click="applyNow"
        >
          {{ $t('job_portal.detail.apply_now') }}
        </button>
        <button
          v-if="!isAuthenticated"
          class="border-primary-500 text-primary-500 hover:bg-primary-50 flex cursor-pointer items-center justify-center rounded-lg border bg-white px-8 py-2.5 text-sm font-semibold transition"
          @click="authStore.showModal(PAGE.LOGIN)"
        >
          {{ $t('header.login') }}
        </button>
      </div>
    </div>

    <PDialog v-model:visible="modalImage" modal pt:mask:class="px-10">
      <template #container="{ closeCallback }">
        <PagesJobPortalJobImageZoom
          :close-modal="closeCallback"
          :image-index="activeSlide"
          :modal-image="modalImage"
          :image-url="galleryImages"
        />
      </template>
    </PDialog>

    <div class="relative h-[200px] w-full rounded-xl lg:h-[400px] xl:border-4 xl:border-white/60 xl:p-1">
      <img :src="carouselImages[activeSlide]" :alt="job.title" class="h-full w-full object-contain" />
      <div class="absolute inset-0 cursor-pointer" @click="openModal"></div>

      <!-- Navigation Arrows (Desktop Only) -->
      <button
        class="absolute top-1/2 -left-5 hidden -translate-y-1/2 items-center justify-center rounded-full bg-white/80 p-2 shadow-lg transition-all duration-300 hover:bg-white hover:shadow-xl md:flex"
        aria-label="Previous slide"
        @click="prevSlide"
        @mouseenter="stopAutoSlide"
        @mouseleave="startAutoSlide"
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          class="h-6 w-6 text-gray-700"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          stroke-width="2"
        >
          <path stroke-linecap="round" stroke-linejoin="round" d="M15 19l-7-7 7-7" />
        </svg>
      </button>

      <button
        class="absolute top-1/2 -right-5 hidden -translate-y-1/2 items-center justify-center rounded-full bg-white/80 p-2 shadow-lg transition-all duration-300 hover:bg-white hover:shadow-xl md:flex"
        aria-label="Next slide"
        @click="nextSlide"
        @mouseenter="stopAutoSlide"
        @mouseleave="startAutoSlide"
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          class="h-6 w-6 text-gray-700"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          stroke-width="2"
        >
          <path stroke-linecap="round" stroke-linejoin="round" d="M9 5l7 7-7 7" />
        </svg>
      </button>

      <div class="absolute inset-x-0 bottom-6 flex items-center justify-center gap-2">
        <span
          v-for="(indicator, index) in galleryIndicators"
          :key="`indicator-${index}`"
          class="cursor-pointer rounded-full transition-all duration-300"
          :class="[activeSlide === index % carouselImages.length ? 'bg-primary-500 h-2 w-8' : 'h-2 w-2 bg-white/70']"
          @click="goToSlide(index % carouselImages.length)"
        ></span>
      </div>
    </div>
  </section>
</template>

<style scoped>
/* Add any custom styles if needed */
</style>
