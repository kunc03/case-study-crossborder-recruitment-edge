<script setup lang="ts">
import { computed } from 'vue';

const props = defineProps<{
  videoUrl?: string;
}>();

const embedUrl = computed(() => {
  if (!props.videoUrl) return '';
  try {
    const url = new URL(props.videoUrl);
    if (url.hostname.includes('youtu.be')) {
      const id = url.pathname.replace('/', '');
      return `https://www.youtube.com/embed/${id}`;
    }
    if (url.hostname.includes('youtube.com')) {
      const params = url.searchParams;
      const id = params.get('v');
      if (id) {
        return `https://www.youtube.com/embed/${id}`;
      }
      const pathMatch = url.pathname.match(/\/embed\/(.+)/);
      if (pathMatch) {
        return `https://www.youtube.com/embed/${pathMatch[1]}`;
      }
    }
  } catch (err) {
    console.error('Invalid video URL', err);
  }
  return props.videoUrl;
});
</script>

<template>
  <section v-if="embedUrl" id="company-video" class="space-y-4 rounded-2xl bg-white p-6 shadow-sm">
    <div class="flex items-center justify-between">
      <p class="text-primary-500 text-xl font-semibold">Company Video</p>
    </div>
    <div class="overflow-hidden rounded-2xl border border-gray-200 bg-black">
      <div class="relative" style="padding-top: 56.25%">
        <iframe
          v-if="embedUrl"
          :src="embedUrl"
          class="absolute inset-0 h-full w-full"
          title="Company Video"
          frameborder="0"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowfullscreen
        ></iframe>
      </div>
    </div>
  </section>
</template>
