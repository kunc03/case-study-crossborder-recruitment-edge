<script lang="ts" setup>
const guideStore = useGuideStore();
</script>

<template>
  <div class="py-4">
    <div class="mb-6 flex items-center justify-between">
      <h2 class="text-2xl font-bold text-gray-900">{{ $t('guides.other_guides') }}</h2>
      <NuxtLink to="/guides" class="flex items-center font-medium text-emerald-700 hover:underline">
        {{ $t('guides.see_all') }}
        <svg class="ml-1 h-4 w-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
          <path d="M9 5l7 7-7 7" />
        </svg>
      </NuxtLink>
    </div>

    <div class="flex gap-4 overflow-x-auto pb-2">
      <PagesGuidesItem v-for="item in guideStore.otherGuides" :key="item.id" :data="item" class="basis-1/4" />
    </div>
  </div>
</template>
