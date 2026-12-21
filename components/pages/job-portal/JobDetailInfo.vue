<script setup lang="ts">
type DetailSection = {
  title: string;
  body: string;
  tags?: string[];
};

const props = defineProps<{
  detailSections: DetailSection[];
}>();

// Convert title to kebab-case for section IDs
const getSectionId = (title: string): string => {
  return title.toLowerCase().replace(/\s+/g, '-');
};
</script>

<template>
  <div class="flex flex-col gap-6 rounded-2xl bg-[#F8F9FA] px-4 pt-6 pb-6 text-gray-800 lg:px-8">
    <h2 class="text-primary-500 text-2xl font-semibold">{{ $t('job_portal.detail.detailed_info') }}</h2>

    <div class="space-y-6">
      <div
        v-for="section in detailSections"
        :id="getSectionId($t(section.title))"
        :key="section.title"
        class="grid gap-4 border-b border-gray-200 pb-6 last:border-b-0 last:pb-0 md:grid-cols-[200px_1fr]"
      >
        <div class="flex-shrink-0">
          <p class="text-sm font-semibold text-gray-900">{{ $t(section.title) }}</p>
        </div>
        <div class="space-y-3">
          <div v-if="section.tags && section.tags.length" class="flex flex-wrap gap-2">
            <span
              v-for="tag in section.tags"
              :key="tag"
              class="rounded-lg bg-neutral-100 px-3 py-1 text-xs font-semibold tracking-wide text-gray-600"
            >
              {{ tag }}
            </span>
          </div>
          <div class="space-y-3 text-sm leading-relaxed text-gray-700">
            <p v-for="paragraph in section.body.split('\n\n')" :key="paragraph">
              {{ paragraph }}
            </p>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
/* Minimal styling for a clean info list */
</style>
