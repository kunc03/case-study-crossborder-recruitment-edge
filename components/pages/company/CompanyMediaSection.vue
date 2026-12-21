<script setup lang="ts">
import type { Company } from '~/types/company';
import { getImageUrl } from '~/composables/useSupabase';

const props = defineProps<{
  company: Company | null;
  loading?: boolean;
}>();

const showAllPhotos = ref(false);
const initialPhotoCount = 6;

const displayedPhotos = computed(() => {
  if (!props.company?.photos) return [];
  if (showAllPhotos.value) {
    return props.company.photos;
  }
  return props.company.photos.slice(0, initialPhotoCount);
});

const hasMorePhotos = computed(() => {
  return (props.company?.photos?.length || 0) > initialPhotoCount;
});

const youtubeEmbedUrl = computed(() => {
  if (!props.company?.video) return null;

  const url = props.company.video;

  // Handle various YouTube URL formats
  let videoId = null;

  // Format: https://www.youtube.com/watch?v=VIDEO_ID
  const watchMatch = url.match(/[?&]v=([^&]+)/);
  if (watchMatch) {
    videoId = watchMatch[1];
  }

  // Format: https://youtu.be/VIDEO_ID
  const shortMatch = url.match(/youtu\.be\/([^?&]+)/);
  if (shortMatch) {
    videoId = shortMatch[1];
  }

  // Format: https://www.youtube.com/embed/VIDEO_ID
  const embedMatch = url.match(/youtube\.com\/embed\/([^?&]+)/);
  if (embedMatch) {
    videoId = embedMatch[1];
  }

  if (videoId) {
    return `https://www.youtube.com/embed/${videoId}`;
  }

  return null;
});

const getPhotoUrl = (image: string) => {
  return getImageUrl(image);
};
</script>

<template>
  <div class="space-y-6">
    <!-- Media Header -->
    <div class="flex items-center gap-2">
      <svg class="text-primary-500 h-6 w-6" fill="currentColor" viewBox="0 0 24 24">
        <path
          d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"
        />
      </svg>
      <p class="text-primary-500 text-lg font-semibold lg:text-xl">{{ $t('company_detail.media_title') }}</p>
    </div>

    <!-- Photos Grid -->
    <div v-if="company?.photos && company.photos.length > 0" class="space-y-4">
      <div class="grid grid-cols-2 gap-3 lg:grid-cols-3">
        <div
          v-for="(photo, index) in displayedPhotos"
          :key="photo.id || index"
          class="aspect-square overflow-hidden bg-gray-100"
        >
          <img
            :src="getPhotoUrl(photo.image)"
            :alt="$t('company_detail.company_photo')"
            class="h-full w-full object-cover"
          />
        </div>
      </div>

      <!-- Show More Button -->
      <div v-if="hasMorePhotos && !showAllPhotos" class="flex justify-center">
        <button
          class="border-primary-500 text-primary-500 hover:bg-primary-50 rounded-full border px-6 py-2 text-sm font-medium transition-colors"
          @click="showAllPhotos = true"
        >
          {{ $t('company_detail.show_more') }}
        </button>
      </div>
    </div>

    <!-- No Photos State -->
    <div v-else-if="!loading" class="py-4 text-center text-sm text-gray-500">{{ $t('company_detail.no_photos') }}</div>

    <!-- YouTube Video -->
    <div v-if="youtubeEmbedUrl" class="relative mt-6 overflow-hidden rounded-2xl">
      <div class="aspect-video w-full">
        <iframe
          :src="youtubeEmbedUrl"
          class="h-full w-full"
          frameborder="0"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowfullscreen
        ></iframe>
      </div>
    </div>
  </div>
</template>
