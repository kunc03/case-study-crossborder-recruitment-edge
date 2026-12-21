<template>
  <header class="relative h-[200px] w-full overflow-hidden lg:h-[350px]">
    <template v-if="imageUrl">
      <img
        :src="imageUrl"
        class="h-full w-full scale-125 object-cover object-[center_45%]"
        alt="Header"
        @error="onImageError"
      />
      <div class="bg-primary-800 absolute inset-0" :style="{ opacity: overlayOpacity }"></div>
    </template>
    <template v-else>
      <img src="/images/hero-news.svg" class="h-full w-full scale-125 object-cover object-[center_45%]" alt="Header" />
      <div class="bg-primary-800 absolute inset-0 opacity-85"></div>
    </template>

    <div class="absolute inset-0 z-10 flex items-center justify-center">
      <h1 class="text-5xl font-bold text-white lg:!text-6xl">News</h1>
    </div>
  </header>
</template>

<script setup lang="ts">
import { usePageBanner } from '~/composables/usePageBanner';
const { imageUrl, overlayOpacity, onImageError } = usePageBanner('news');
</script>
