<script setup lang="ts">
import type { GuidesItem } from '~/types/guides';

const copied = ref<Record<string, boolean>>({});

const guideStore = useGuideStore();

const copyLink = async (slug: string) => {
  try {
    const guide = guideStore.guides.find((a: GuidesItem) => a.slug === slug);
    if (!guide) return;

    await navigator.clipboard.writeText(window.location.origin + '/guides/' + guide.slug);
    copied.value[slug] = true;

    setTimeout(() => {
      copied.value[slug] = false;
    }, 2000);
  } catch (err) {
    console.error('Failed to copy: ', err);
  }
};
</script>

<template>
  <div class="flex flex-col">
    <div v-if="guideStore.guides.length > 0" class="divide-y divide-neutral-200">
      <div
        v-for="(data, index) in guideStore.guides"
        :key="index"
        class="flex flex-col gap-4 py-6 md:flex-row md:items-start"
      >
        <div class="flex flex-1 flex-col gap-3">
          <div class="flex flex-wrap items-start gap-3">
            <button
              class="text-primary-500 ml-auto flex cursor-pointer items-center gap-1 text-sm font-semibold"
              @click="() => copyLink(data.slug)"
            >
              {{ copied[data.slug] ? $t('guides.copied') : $t('guides.share') }}
              <IconShare />
            </button>
          </div>

          <NuxtLink v-if="data?.slug" :to="`/guides/${data.slug}`">
            <h4 class="line-clamp-2 text-lg font-bold">{{ data.title }}</h4>
          </NuxtLink>

          <p class="line-clamp-2 text-sm text-neutral-600">
            {{ extractTextFromHtml(data?.content) }}
          </p>

          <NuxtLink
            :to="`/guides/${data?.slug}`"
            class="text-primary-500 hover:text-primary-400 mt-2 flex w-[140px] items-center gap-2 text-sm font-semibold"
          >
            {{ $t('guides.read_more') }} <IconArrowRight />
          </NuxtLink>
        </div>
      </div>
    </div>
    <div v-else class="flex flex-col items-center justify-center py-16 text-neutral-500">
      <p class="text-lg font-semibold">{{ $t('guides.no_guides') }}</p>
    </div>
  </div>
</template>
