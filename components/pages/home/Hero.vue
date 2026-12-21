<script setup lang="ts">
const authStore = useAuthStore();
const landingPageStore = useLandingPageStore();
const settings = computed(() => landingPageStore.landingPage);
const { getProgramStats } = landingPageStore;
const { programStat, landingPage } = storeToRefs(landingPageStore);
const bannerImage = computed(() => {
  const width = import.meta.client ? authStore.viewportWidth || window.innerWidth : 1024;
  let path = '';
  if (width < 640) {
    path = landingPage.value?.bannerimage_sm || landingPage.value?.banner_image || '';
  } else {
    path = landingPage.value?.banner_image || '';
  }
  return getImageUrl(path);
});

const isVideo = computed(() => {
  const url = bannerImage.value;
  if (!url) return false;
  const path = url.split('?')[0];
  const videoExtensions = ['.mp4', '.webm', '.ogg', '.mov', '.m4v'];
  return videoExtensions.some((ext) => path.toLowerCase().endsWith(ext));
});

onMounted(async () => {});
</script>

<template>
  <div>
    <div class="relative h-[663px] overflow-hidden md:h-[768px]">
      <video
        v-if="isVideo"
        :key="bannerImage"
        autoplay
        loop
        muted
        playsinline
        class="absolute inset-0 z-0 h-full w-full object-cover"
      >
        <source :src="bannerImage" />
      </video>
      <div
        v-else
        class="absolute inset-0 z-0"
        :style="{
          backgroundImage: `url(${bannerImage})`,
          backgroundPosition: 'center',
          backgroundRepeat: 'no-repeat',
          backgroundSize: 'cover',
        }"
      ></div>
      <div class="relative mx-auto flex w-full max-w-[1241px] px-4 py-8 md:top-1/2 md:-translate-y-1/2">
        <div class="max-w-[309px] md:max-w-[calc(100vw-500px)] xl:max-w-[712px]">
          <div class="mb-4 font-extrabold text-white md:!text-[55px]" v-html="landingPage?.banner_title"></div>
          <div
            class="mb-4 text-sm font-medium text-white md:mb-8 md:text-lg"
            v-html="landingPage?.banner_subtitle"
          ></div>
          <PButton
            :label="$t('home.hero.apply_now')"
            severity="contrast"
            class="px-8"
            @click="authStore.handleApplyNow"
          />
        </div>
      </div>
    </div>
    <div class="bg-[#063954]">
      <div
        class="divide-line-200 mx-auto grid w-full max-w-[1241px] grid-cols-2 space-y-12 divide-x px-4 py-4 md:grid-cols-4 md:space-y-0 md:py-8"
      >
        <div
          v-for="(item, index) in programStat"
          :key="index"
          class="pl-6 text-white"
          :class="{
            'md:border-r-line-200 border-[#063954]': index === 1,
          }"
        >
          <div class="mb-4 flex items-center gap-4">
            <img
              :src="getImageUrl(item.icon)"
              :alt="item.name + ' Icon'"
              class="h-10 w-10 md:h-[46px] md:w-[46px]"
            />
            <span
              class="wysiwyg-content text-base font-semibold !text-white md:text-xl [&_*]:!text-white"
              v-html="item.name"
            ></span>
          </div>
          <span class="block text-[32px] font-bold md:text-[55px]">{{ item.amount }}+</span>
        </div>
      </div>
    </div>
  </div>
</template>
