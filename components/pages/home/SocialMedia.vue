<script lang="ts" setup>
import { onMounted, computed } from 'vue';
import { useInstagramStore } from '~/stores/instagram';

const landingPageStore = useLandingPageStore();
const settings = computed(() => landingPageStore.landingPage); // <-- ensure this path is correct

const instagramStore = useInstagramStore();

onMounted(async () => {
  console.log('store before fetch:', instagramStore);
  await instagramStore.fetchInstagram();
  console.log('store after fetch:', instagramStore);
});

const socialMedia = computed(() => instagramStore.instagram);
const videoRefs = ref<(HTMLVideoElement | null)[]>([]);
const isPlaying = ref<boolean[]>([]);

const togglePlay = (index: number) => {
  const video = videoRefs.value[index];
  if (!video) return;

  if (video.paused) {
    video.play();
    isPlaying.value[index] = true;
  } else {
    video.pause();
    isPlaying.value[index] = false;
  }
};

const formatDate = (dateString: string) => {
  if (!dateString) return '';
  const date = new Date(dateString);
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(date);
};
</script>

<template>
  <div class="py-4">
    <span class="mb-10 block text-center text-[32px] font-extrabold">{{ $t('home.social_media.title') }}</span>
    <div class="grid-col-1 grid gap-4 sm:grid-cols-3">
      <a
        v-for="(item, index) in socialMedia"
        :key="index"
        :href="item.permalink"
        target="_blank"
        rel="noopener"
        class="block rounded-lg bg-white p-5 shadow-sm transition hover:shadow-md"
      >
        <div class="mb-3 flex items-center gap-3">
          <img src="/svg/logo.svg" loading="lazy" class="h-[44px]" />
          <div class="flex flex-col justify-center gap-1 overflow-hidden">
            <span class="block truncate text-sm font-bold">Kakehashi</span>
            <span class="block truncate text-xs font-medium text-neutral-400">{{ item.username }} </span>
          </div>
          <div class="ml-auto">
            <IconInstagram />
          </div>
        </div>
        <!-- 🔥 detect if video or image -->
        <div class="mb-3">
          <template v-if="item.media_url.endsWith('.mp4')">
            <div class="relative h-96">
              <!-- fixed height like image post -->
              <video
                :ref="(el) => (videoRefs[index] = el)"
                :src="getImageUrl(item.media_url)"
                playsinline
                class="h-full w-full rounded-md object-cover"
                muted
              ></video>

              <!-- Play/Pause overlay button -->
              <button class="absolute inset-0 flex items-center justify-center bg-black/30 text-white">
                <svg
                  v-if="!isPlaying[index]"
                  xmlns="http://www.w3.org/2000/svg"
                  class="h-12 w-12"
                  fill="white"
                  viewBox="0 0 24 24"
                >
                  <path d="M8 5v14l11-7z" />
                </svg>
                <svg v-else xmlns="http://www.w3.org/2000/svg" class="h-12 w-12" fill="white" viewBox="0 0 24 24">
                  <path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z" />
                </svg>
              </button>
            </div>
          </template>

          <template v-else>
            <div class="h-96">
              <!-- same height wrapper for images -->
              <img
                :src="getImageUrl(item.media_url)"
                loading="lazy"
                alt="gambar"
                class="h-full w-full rounded-md object-cover"
              />
            </div>
          </template>
        </div>

        <div class="text-xs font-medium text-neutral-400">
          {{ formatDate(item.upload_date) }} .
          <span class="text-xs font-medium text-[#2AA3EF]"> Instagram</span>
        </div>
        <div class="text-sm text-neutral-600">
          <span v-html="item.caption"></span>
        </div>
      </a>
    </div>
  </div>
</template>
