<script setup lang="ts">
import { format } from 'date-fns';
const guideStore = useGuideStore();

const guide = computed(() => guideStore.guidesDetail);

const copied = ref(false);
const props = defineProps<{
  showCategory: boolean;
}>();

const copyLink = async () => {
  try {
    await navigator.clipboard.writeText(window.location.href);
    copied.value = true;
    setTimeout(() => (copied.value = false), 2000);
  } catch (err) {
    console.error('Failed to copy: ', err);
  }
};

// const publishedDate = computed(() => {
//   if (!guide.value?.publishedat) return '-';
//   return format(new Date(guide.value?.publishedat), 'dd MMM yyyy');
// });
</script>

<template>
  <div>
    <img
      v-if="guide?.image"
      :src="getImageUrl(guide?.image)"
      alt="main content image"
      class="h-[500px] w-full object-cover"
      loading="lazy"
    />

    <div class="mt-4 flex items-start justify-between">
      <p class="mt-4 mr-4 text-base font-semibold sm:text-[28px]">
        {{ guide?.title }}
      </p>
      <div class="hidden min-w-[110px] justify-end sm:flex">
        <button
          type="button"
          class="text-primary-500 flex cursor-pointer items-center gap-2 py-2 font-semibold"
          @click="copyLink"
        >
          {{ copied ? $t('guides.copied') : $t('guides.share') }}
          <IconShare class="h-7 w-7" />
        </button>
      </div>
    </div>

    <div class="flex flex-wrap items-center gap-1 sm:my-6 sm:gap-3">
      <div class="flex w-full justify-between sm:w-auto">
        <div class="mr-3 flex flex-wrap items-center gap-2 text-sm text-gray-500 md:text-base">
          <!-- <span>By {{ guide }}</span>
          <span class="pb-1 text-3xl text-gray-200 md:inline">•</span>
          <span>{{ publishedDate }}</span> -->
        </div>
        <button
          type="button"
          class="text-primary-500 flex cursor-pointer items-center gap-2 py-2 text-base font-semibold sm:hidden"
          @click="copyLink"
        >
          {{ copied ? $t('guides.copied') : $t('guides.share') }}
          <IconShare class="h-6 w-6" />
        </button>
      </div>
    </div>

    <div class="mx-auto max-w-4xl">
      <!-- eslint-disable-next-line vue/no-v-html -->
      <div class="article-content whitespace-pre-wrap" v-html="guide?.content"></div>
    </div>
  </div>
</template>
