<script setup lang="ts">
import type { Category } from '~/types/faq';

const faqStore = useFaqStore();
const { categories, selectedCategory } = storeToRefs(faqStore);

const handleSelect = (data: Category) => {
  selectedCategory.value = { ...data, faq: data.faq.map((i) => ({ ...i, isCollapse: true })) };
};
</script>

<template>
  <div class="mx-auto w-full max-w-[1241px] px-4 !py-6 md:!py-10">
    <h3 class="mb-2 text-center !text-[26px] font-bold md:mb-4 md:!text-[32px]">{{ $t('faq_page.title') }}</h3>
    <p class="mx-auto mb-8 max-w-[1030px] text-center text-sm text-neutral-700 md:mb-10">
      {{ $t('faq_page.description') }}
    </p>
    <div class="flex flex-col gap-4 md:flex-row md:gap-6">
      <div class="w-full md:max-w-[321px]">
        <h4 class="text-[26px] font-bold">{{ $t('faq_page.toc_title') }}</h4>
        <div class="mt-4 flex gap-1 overflow-x-auto md:flex-col">
          <div
            v-for="(item, index) in categories.sort((a, b) => a.sort_order - b.sort_order)"
            :key="index"
            role="button"
            tabindex="0"
            class="flex flex-none cursor-pointer justify-between gap-4 rounded-xl p-3 pt-0 text-base text-neutral-700 md:pt-3 md:text-lg"
            :class="{ 'text-primary md:bg-primary-50 font-semibold': selectedCategory?.id === item.id }"
            @click="handleSelect(item)"
          >
            <span>{{ item.name }}</span>
            <IconChevronRight class="hidden md:block" />
          </div>
        </div>
      </div>
      <div class="flex flex-1 flex-col gap-6">
        <PPanel
          v-for="(item, index) in selectedCategory?.faq.sort((a, b) => a.orderincategory - b.orderincategory)"
          :key="index"
          v-model:collapsed="item.isCollapse"
          toggleable
          pt:root:class="!rounded-[10px]"
          pt:header:class="p-4"
          @click="item.isCollapse = !item.isCollapse"
        >
          <template #header>
            <h4 class="!text-base font-semibold md:!text-lg">
              {{ item.question }}
            </h4>
          </template>
          <template #togglebutton>
            <button class="flex items-center justify-center text-2xl">
              <IconPlus v-if="item.isCollapse" />
              <IconMinus v-else />
            </button>
          </template>
          <p v-html="item.answer"></p>
        </PPanel>
      </div>
    </div>
  </div>
</template>
