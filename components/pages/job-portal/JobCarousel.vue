<script lang="ts" setup>
import { computed, ref, onMounted, onUnmounted, watch } from 'vue';
import { useJobStore } from '@/stores/job';
import { getImageUrl } from '@/composables/useSupabase';

const jobStore = useJobStore();
const currentSlide = ref(0);

const sortedBanners = computed(() => {
  return [...jobStore.jobBanner].sort((a, b) => {
    const aSort = Number(a.sort ?? 0);
    const bSort = Number(b.sort ?? 0);
    return aSort - bSort;
  });
});

const bannerSlides = computed(() =>
  sortedBanners.value
    .map((banner) => {
      if (!banner || !banner.image) return '';
      return getImageUrl(banner.image);
    })
    .filter((url): url is string => Boolean(url)),
);

const slides = computed(() => bannerSlides.value);

const goToSlide = (index: number) => {
  if (!slides.value.length) return;
  currentSlide.value = index % slides.value.length;
};

const nextSlide = () => {
  if (!slides.value.length) return;
  currentSlide.value = (currentSlide.value + 1) % slides.value.length;
};

const prevSlide = () => {
  if (!slides.value.length) return;
  currentSlide.value = (currentSlide.value - 1 + slides.value.length) % slides.value.length;
};

let autoPlayInterval: ReturnType<typeof setInterval> | null = null;

const startAutoPlay = () => {
  stopAutoPlay();
  if (slides.value.length <= 1) return;
  autoPlayInterval = setInterval(() => {
    nextSlide();
  }, 5000);
};

const stopAutoPlay = () => {
  if (autoPlayInterval) {
    clearInterval(autoPlayInterval);
    autoPlayInterval = null;
  }
};

onMounted(() => {
  startAutoPlay();
});

onUnmounted(() => {
  stopAutoPlay();
});

watch(
  slides,
  (current) => {
    if (!current.length) {
      stopAutoPlay();
      currentSlide.value = 0;
    } else {
      if (currentSlide.value >= current.length) {
        currentSlide.value = 0;
      }
      startAutoPlay();
    }
  },
  { immediate: true },
);
</script>

<template>
  <div v-if="slides.length" class="relative w-full">
    <!-- Carousel Container -->
    <div class="relative w-full overflow-hidden">
      <div class="aspect-[16/9] max-h-[500px] w-full">
        <div
          class="flex h-full transition-transform duration-500 ease-in-out"
          :style="{ transform: `translateX(-${currentSlide * 100}%)` }"
        >
          <div v-for="(slide, index) in slides" :key="index" class="min-w-full">
            <img
              :src="slide"
              :alt="`Job portal slide ${index + 1}`"
              class="h-full max-h-[500px] w-full object-contain"
              @mouseenter="stopAutoPlay"
              @mouseleave="startAutoPlay"
            />
          </div>
        </div>
      </div>
    </div>

    <!-- Navigation Buttons & Dots (hanya jika slide > 1) -->
    <template v-if="slides.length > 1">
      <!-- Previous Button -->
      <button
        class="absolute top-1/2 -left-5 z-50 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/80 text-gray-800 shadow-lg transition-all duration-300 hover:scale-110 hover:bg-white"
        :aria-label="'Previous slide'"
        @click="prevSlide"
        @mouseenter="stopAutoPlay"
        @mouseleave="startAutoPlay"
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          fill="none"
          viewBox="0 0 24 24"
          stroke-width="2.5"
          stroke="currentColor"
          class="h-6 w-6"
        >
          <path stroke-linecap="round" stroke-linejoin="round" d="M15.75 19.5L8.25 12l7.5-7.5" />
        </svg>
      </button>

      <!-- Next Button -->
      <button
        class="absolute top-1/2 -right-5 z-50 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/80 text-gray-800 shadow-lg transition-all duration-300 hover:scale-110 hover:bg-white"
        :aria-label="'Next slide'"
        @click="nextSlide"
        @mouseenter="stopAutoPlay"
        @mouseleave="startAutoPlay"
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          fill="none"
          viewBox="0 0 24 24"
          stroke-width="2.5"
          stroke="currentColor"
          class="h-6 w-6"
        >
          <path stroke-linecap="round" stroke-linejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" />
        </svg>
      </button>

      <!-- Navigation Dots -->
      <div class="mt-6 flex items-center justify-center gap-2">
        <button
          v-for="(slide, index) in slides"
          :key="index"
          :class="[
            'transition-all duration-300 ease-in-out',
            currentSlide === index
              ? 'bg-primary-500 h-2 w-8 rounded-full'
              : 'h-2 w-2 rounded-full bg-gray-300 hover:bg-gray-400',
          ]"
          :aria-label="`Go to slide ${index + 1}`"
          @click="goToSlide(index)"
        ></button>
      </div>
    </template>
  </div>
</template>

<style scoped>
/* Smooth transition untuk dots dan buttons */
button {
  cursor: pointer;
}
</style>
