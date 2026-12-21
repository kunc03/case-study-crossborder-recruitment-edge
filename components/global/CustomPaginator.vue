<script setup lang="ts">
const props = defineProps({
  totalRecords: { type: Number, required: true },
  rows: { type: Number, default: 10 },
  pageLinkSize: { type: Number, default: 3 },
  page: { type: Number, default: 1 },
});

const emit = defineEmits<{
  page: [page: number];
  'update:page': [page: number];
}>();

const { t } = useI18n();

const currentPage = ref(props.page || 1);

watch(
  () => props.page,
  (val) => {
    if (val && val !== currentPage.value) {
      currentPage.value = val;
    }
  },
);

const totalPages = computed(() => Math.ceil(props.totalRecords / props.rows));

function goToPage(page: number) {
  if (page < 1 || page > totalPages.value) return;
  currentPage.value = page;
  emit('page', page);
  emit('update:page', page);
}

const visiblePages = computed(() => {
  const total = totalPages.value;
  const current = currentPage.value;
  const maxVisible = props.pageLinkSize;

  const pages: (number | string)[] = [];

  const half = Math.floor(maxVisible / 2);
  let start = Math.max(2, current - half);
  let end = Math.min(total - 1, current + half);

  if (end - start < maxVisible - 1) {
    if (start === 2) {
      end = Math.min(total - 1, start + maxVisible - 1);
    } else {
      start = Math.max(2, end - maxVisible + 1);
    }
  }

  pages.push(1);
  if (start > 2) pages.push('...');

  for (let i = start; i <= end; i++) pages.push(i);

  if (end < total - 1) pages.push('...');
  if (total > 1) pages.push(total);

  return pages;
});
</script>

<template>
  <nav class="flex items-center md:gap-2">
    <!-- Previous Button -->
    <button
      class="disabled:text-gray-400s flex cursor-pointer items-center gap-1 rounded px-3 py-1 text-neutral-500 hover:bg-gray-100 disabled:cursor-not-allowed disabled:text-neutral-300"
      :disabled="currentPage === 1"
      @click="goToPage(currentPage - 1)"
    >
      <IconLinearArrowLeft class="h-5" :custom-class="currentPage === 1 ? 'text-neutral-300' : 'text-neutral-500'" />
      <span class="text-sm md:text-base">{{ t('pagination.previous') }}</span>
    </button>

    <!-- Page Numbers -->
    <template v-for="(page, index) in visiblePages" :key="index">
      <button
        v-if="typeof page === 'number'"
        class="flex h-7 w-7 cursor-pointer items-center justify-center rounded-full px-3 py-1 text-center text-xs font-medium md:h-10 md:w-10 md:text-sm lg:text-base"
        :class="
          page === currentPage
            ? 'bg-primary-500 border-primary-100 border-2 text-white'
            : 'text-neutral-500 hover:bg-gray-100'
        "
        @click="goToPage(page)"
      >
        {{ page }}
      </button>
      <span v-else class="px-2 text-neutral-500">...</span>
    </template>

    <!-- Next Button -->
    <button
      class="disabled:text-gray-400s flex cursor-pointer items-center gap-1 rounded px-3 py-1 text-neutral-500 hover:bg-gray-100 disabled:cursor-not-allowed disabled:text-neutral-300"
      :disabled="currentPage === totalPages"
      @click="goToPage(currentPage + 1)"
    >
      <span class="text-sm md:text-base">{{ t('pagination.next') }}</span>
      <IconLinearArrowRight
        class="h-5"
        :custom-class="currentPage === totalPages ? 'text-neutral-300' : 'text-neutral-500'"
      />
    </button>
  </nav>
</template>
