<script setup lang="ts">
import type { Statistic, StatisticItem, StatisticTranslation, StatisticItemTranslation } from '~/types/statistic';

const supabase = useSupabase();
const { locale } = useI18n();

const { data: statistics } = await useAsyncData('home-statistics', async () => {
  const { data, error } = await supabase
    .from('statistics')
    .select(
      '*, items:statistic_items(*, item_translations:statistic_items_translation(*)), translations:statistics_translation(*)',
    )
    .eq('is_active', true)
    .order('sort_order', { ascending: true });

  if (error) {
    console.error('Error fetching statistics:', error);
    return [];
  }

  // Sort items
  data.forEach((stat: Statistic) => {
    if (stat.items) {
      stat.items.sort((a: StatisticItem, b: StatisticItem) => a.sort_order - b.sort_order);
    }
  });

  return data;
});

const getStat = (code: string) => {
  const stat = statistics.value?.find((s: Statistic) => s.code === code);
  if (!stat) return null;

  const langMap: Record<string, string> = {
    vi: 'vn',
    zh: 'ch',
    id: 'id',
    ja: 'jp',
    en: 'en',
  };
  const currentDbLang = langMap[locale.value] || 'en';
  const trans = stat.translations?.find((t: StatisticTranslation) => t.lang === currentDbLang);

  const mappedItems = stat.items?.map((item: StatisticItem) => {
    const itemTrans = item.item_translations?.find((t: StatisticItemTranslation) => t.lang === currentDbLang);
    return {
      ...item,
      label: itemTrans?.label ? itemTrans.label : item.label,
    };
  });

  // If a translation exists and its fields are not empty, use them. Otherwise fallback to base.
  return {
    ...stat,
    title: trans?.title ? trans.title : stat.title,
    subtitle: trans?.subtitle ? trans.subtitle : stat.subtitle,
    items: mappedItems,
  };
};
</script>

<template>
  <div class="relative w-full">
    <!-- Top wave -->
    <div class="relative h-[40px] w-full overflow-hidden leading-[0] md:h-[80px]">
      <svg
        class="wave-svg absolute bottom-0 h-full w-[200%]"
        viewBox="0 0 2880 400"
        preserveAspectRatio="none"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path d="M0,200 Q360,0 720,200 T1440,200 Q1800,0 2160,200 T2880,200 L2880,400 L0,400 Z" fill="#FEFAE9" />
      </svg>
    </div>

    <div class="bg-[#FEFAE9] py-10 md:py-20">
      <div class="mx-auto w-full max-w-[1241px] px-4">
        <h3 class="mb-4 text-center !text-[26px] font-extrabold md:!text-[32px]">
          {{ settings?.statistics_title || $t('home.graph.title') }}
        </h3>
        <div
          class="wysiwyg-content mx-auto max-w-[1030px] text-center text-sm font-medium text-neutral-700 md:text-base"
          v-html="settings?.statistics_subtitle || $t('home.graph.description')"
        ></div>
        <div class="mt-8 grid grid-cols-12 gap-5 rounded-[2rem] bg-[#EAF9FA] p-3 md:p-4 lg:mt-10 lg:gap-6 lg:p-6">
          <ClientOnly>
            <PagesHomeChartProjectDemand
              v-if="getStat('demand')"
              :data="getStat('demand')"
              class="order-1 col-span-12 md:col-span-5 lg:col-span-4"
            />
            <PagesHomeChartGrowthForeignWorker
              v-if="getStat('growth')"
              :data="getStat('growth')"
              class="order-2 col-span-12 md:col-span-7 lg:col-span-8"
            />
            <PagesHomeChartDistributionForeign
              v-if="getStat('distribution')"
              :data="getStat('distribution')"
              class="order-3 col-span-12 md:col-span-4 lg:col-span-4"
            />
            <PagesHomeChartPaybackTimeline
              v-if="getStat('payback')"
              :data="getStat('payback')"
              class="order-4 col-span-12 md:col-span-4 lg:col-span-4"
            />
            <PagesHomeChartJobSatisfaction
              v-if="getStat('satisfaction')"
              :data="getStat('satisfaction')"
              class="order-5 col-span-12 md:col-span-4 lg:col-span-4"
            />
            <template #fallback>
              <div class="col-span-12 flex justify-center py-20">
                <PSkeleton width="100%" height="400px" />
              </div>
            </template>
          </ClientOnly>
        </div>
      </div>
    </div>

    <!-- Bottom wave -->
    <div class="relative h-[40px] w-full rotate-180 overflow-hidden leading-[0] md:h-[80px]">
      <svg
        class="wave-svg absolute bottom-0 h-full w-[200%]"
        viewBox="0 0 2880 400"
        preserveAspectRatio="none"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path d="M0,200 Q360,0 720,200 T1440,200 Q1800,0 2160,200 T2880,200 L2880,400 L0,400 Z" fill="#FEFAE9" />
      </svg>
    </div>
  </div>
</template>

<style scoped>
.wave-svg {
  animation: wave-move 10s linear infinite;
}

@keyframes wave-move {
  0% {
    transform: translateX(0);
  }
  100% {
    transform: translateX(-50%);
  }
}
</style>
