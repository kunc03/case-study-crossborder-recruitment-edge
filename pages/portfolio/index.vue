<script setup lang="ts">
import type { PortfolioForm as PortfolioFormPayload } from '~/types/portfolio';

const authStore = useAuthStore();
const portfolioStore = usePortfolioStore();
const { user } = storeToRefs(authStore);
const { mine, loading, canEdit } = storeToRefs(portfolioStore);
const { t, locale } = useI18n();

const isEditing = ref(false);
/**
 * True until the first fetch settles. Starts true so a page reload renders
 * the skeleton right away (SSR + first client paint) instead of an empty
 * card that then flips into a spinner.
 */
const initializing = ref(true);

onMounted(async () => {
  try {
    if (user.value?.id) await portfolioStore.fetchMine(user.value.id);
    // No SDM yet: go straight into the create form.
    if (!mine.value) isEditing.value = true;
  } finally {
    initializing.value = false;
  }
});

watch(locale, async () => {
  if (user.value?.id && !isEditing.value) {
    await portfolioStore.fetchMine(user.value.id, true);
  }
});

const statusLabel = computed(() => {
  if (!mine.value) return '';
  return mine.value.is_published ? t('portfolio.status.published') : t('portfolio.status.unpublished');
});

const handleSubmit = async (payload: PortfolioFormPayload) => {
  if (!user.value?.id) return;
  const res = await portfolioStore.save(user.value.id, payload);
  if (res) isEditing.value = false;
};
</script>

<template>
  <div class="bg-neutral-50">
    <GlobalHeroSection :title="$t('portfolio.hero_title')" />
    <div class="container mx-auto flex w-full max-w-[1241px] flex-col gap-6 px-4 pt-10 pb-20">
      <GlobalBreadcrumbs />

      <PagesPortfolioSkeleton v-if="initializing || loading.fetch" />

      <div v-else class="space-y-6 rounded-2xl border border-neutral-200 bg-white p-6 sm:p-8">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 class="text-lg font-bold text-neutral-800">{{ t('portfolio.title') }}</h1>
            <p class="text-sm text-neutral-500">{{ t('portfolio.subtitle') }}</p>
          </div>

          <div v-if="mine" class="flex items-center gap-3">
            <span
              :class="[
                'rounded-full px-3 py-1 text-xs font-semibold',
                mine.is_published ? 'bg-emerald-50 text-emerald-600' : 'bg-neutral-100 text-neutral-500',
              ]"
            >
              {{ statusLabel }}
            </span>
            <PButton
              v-if="canEdit && !isEditing"
              :label="t('portfolio.edit')"
              severity="secondary"
              outlined
              size="small"
              @click="isEditing = true"
            />
          </div>
        </div>

        <!-- Published lock notice -->
        <div
          v-if="mine && mine.is_published"
          class="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-700"
        >
          {{ t('portfolio.published_lock_notice') }}
        </div>

        <!-- Form (create, or edit while unpublished) -->
        <PagesPortfolioForm v-if="isEditing && canEdit" :initial="mine" :saving="loading.save" @submit="handleSubmit" />

        <!-- Read-only view -->
        <PagesPortfolioForm v-else-if="mine" :initial="mine" :disabled="true" />
      </div>
    </div>
  </div>
</template>
