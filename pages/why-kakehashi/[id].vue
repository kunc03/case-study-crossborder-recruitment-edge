<script setup lang="ts">
import { computed } from 'vue';
import { useRoute } from 'vue-router';
import { WhyKakehashiService } from '~/services/whyKakehashi';
import { getImageUrl } from '~/composables/useSupabase';
import { renderRichContent } from '~/utils/contentParser';
import type { WhyKakehashi } from '~/types/why-kakehashi';

const route = useRoute();
const whyKakehashiService = new WhyKakehashiService();
const id = computed(() => route.params.id as string);

// Fetch detail Why Kakehashi by ID
const { data: item, status } = await useAsyncData<WhyKakehashi | null>(`why-kakehashi-detail-${id.value}`, async () => {
  if (!id.value) return null;
  const { data, error } = await whyKakehashiService.getById(id.value);
  if (error) {
    console.error('Error fetching Why Kakehashi detail:', error);
    return null;
  }
  return data ?? null;
});
</script>

<template>
  <div class="min-h-screen bg-white">
    <!-- Hero / Header -->
    <div class="relative bg-linear-to-r from-[#063954] to-[#0a4c6e] py-14 text-white md:py-20">
      <div class="mx-auto max-w-[1000px] px-4">
        <!-- Back Link -->
        <NuxtLink
          to="/why-kakehashi"
          class="mb-6 inline-flex items-center gap-2 text-xs font-semibold text-neutral-300 transition-colors hover:text-white"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M19 12H5M12 19l-7-7 7-7" stroke-linecap="round" stroke-linejoin="round" />
          </svg>
          {{ $t('why_kakehashi.back_to_list') }}
        </NuxtLink>

        <h1 class="text-2xl font-extrabold md:text-4xl">
          {{ item?.title || $t('why_kakehashi.title') }}
        </h1>
      </div>
    </div>

    <!-- Main Content -->
    <div class="mx-auto max-w-[1000px] px-4 py-12 md:py-16">
      <div v-if="status === 'pending'" class="animate-pulse space-y-6">
        <div class="h-80 w-full rounded-2xl bg-neutral-100"></div>
        <div class="h-6 w-3/4 rounded bg-neutral-100"></div>
        <div class="h-4 w-full rounded bg-neutral-100"></div>
      </div>

      <div v-else-if="!item" class="py-20 text-center">
        <p class="text-neutral-500">{{ $t('why_kakehashi.detail_not_found') }}</p>
        <NuxtLink to="/why-kakehashi" class="mt-4 inline-block text-sm font-semibold text-[#00bfcb] hover:underline">
          {{ $t('why_kakehashi.back_to_list_btn') }}
        </NuxtLink>
      </div>

      <div v-else class="space-y-8">
        <!-- Main Image -->
        <div v-if="item.image" class="relative h-[320px] w-full overflow-hidden rounded-2xl shadow-md md:h-[450px]">
          <img :src="getImageUrl(item.image)" :alt="item.title" class="h-full w-full object-cover" />
        </div>

        <!-- List Summary description jika ada -->
        <!-- eslint-disable-next-line vue/no-v-html -->
        <div
          v-if="item.list_description"
          class="wysiwyg-content rounded-xl border-l-4 border-[#00bfcb] bg-[#f4fbfc] p-5 text-sm text-neutral-700 italic md:text-base"
          v-html="renderRichContent(item.list_description)"
        ></div>

        <!-- Detail content description -->
        <div class="wysiwyg-content leading-relaxed text-neutral-700">
          <!-- eslint-disable-next-line vue/no-v-html -->
          <div v-if="item.detail_description" v-html="renderRichContent(item.detail_description)"></div>
          <p v-else class="text-neutral-500">{{ $t('why_kakehashi.empty') }}</p>
        </div>
      </div>
    </div>
  </div>
</template>
