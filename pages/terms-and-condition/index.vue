<script setup lang="ts">
import { LegalService } from '@/services/legal';
import type { LegalContent } from '~/types/legal';

const legalService = new LegalService();
const {
  data: terms,
  pending,
  error,
} = await useAsyncData('terms', () => legalService.getTermsAndConditions() as Promise<{ data: LegalContent | null }>);

definePageMeta({
  breadcrumbs: [
    { label: 'Home', link: '/' },
    { label: 'Terms and Conditions', link: '/terms-and-condition' },
  ],
});
</script>

<template>
  <div class="container mx-auto max-w-[1241px] px-4 py-8 md:py-12">
    <!-- Breadcrumbs -->
    <GlobalBreadcrumbs class="mb-8" />

    <div v-if="pending" class="flex justify-center py-20">
      <div class="border-primary-500 h-12 w-12 animate-spin rounded-full border-t-2 border-b-2"></div>
    </div>

    <div v-else-if="error" class="py-20 text-center text-red-500">Failed to load Terms and Conditions.</div>

    <div v-else class="legal-content">
      <p class="legal-heading text-primary-500 mb-10 text-left text-lg font-extrabold md:text-center md:text-[32px]">
        Kakehashiウェブサイト利用規約
      </p>
      <div v-if="terms?.data?.content" class="prose prose-lg max-w-none" v-html="terms.data.content"></div>
      <div v-else class="text-neutral-500 italic">No content available.</div>
    </div>
  </div>
</template>

<style scoped>
.legal-content :deep(h2) {
  font-size: 1.5rem;
  font-weight: 700;
  margin-top: 2rem;
  margin-bottom: 1rem;
  color: #111827;
}

.legal-content :deep(p:not(.legal-heading)) {
  margin-bottom: 1rem;
  line-height: 1.75;
  color: #374151;
}

.legal-content :deep(ul) {
  list-style-type: disc;
  margin-left: 1.5rem;
  margin-bottom: 1rem;
}

.legal-content :deep(li) {
  margin-bottom: 0.5rem;
}
</style>
