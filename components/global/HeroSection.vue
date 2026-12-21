<template>
  <header class="relative h-[200px] w-full overflow-hidden lg:h-[350px]">
    <img
      :src="background"
      class="h-full w-full scale-125 object-cover object-[center_45%]"
      alt="Header"
      @error="emit('image-error')"
    />

    <div
      class="bg-primary-800 absolute inset-0"
      :class="{ 'opacity-85': overlayOpacity == null }"
      :style="overlayOpacity != null ? { opacity: overlayOpacity } : undefined"
    ></div>

    <div class="absolute inset-0 z-10 flex items-center justify-center">
      <h1 class="text-5xl font-bold text-white lg:!text-6xl">
        {{ title }}
      </h1>
    </div>
  </header>
</template>

<script setup lang="ts">
const emit = defineEmits<{ (e: 'image-error'): void }>();

defineProps({
  title: {
    type: String,
    required: true,
  },
  background: {
    type: String,
    default: '/images/hero-news.svg',
  },
  // null = pakai overlay default (opacity-85)
  overlayOpacity: {
    type: Number,
    default: null,
  },
});
</script>
