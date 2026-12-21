<script setup lang="ts">
import type { Statistic, StatisticItem } from '~/types/statistic';

const Chart = defineAsyncComponent(() => import('highcharts-vue').then((m) => m.Chart || m.default.Chart || m.default));

const { t } = useI18n();

const props = defineProps<{
  data: Statistic;
}>();

const chartOptions = computed(() => ({
  chart: {
    type: 'column' as const,
    style: {
      fontFamily: '"Plus Jakarta Sans", sans-serif',
      fontSize: '14px',
    },
    height: 280,
  },
  credits: {
    enabled: false,
  },
  legend: {
    enabled: false,
  },
  title: { text: '' },
  tooltip: {
    valueSuffix: '%',
  },
  plotOptions: {
    column: {
      pointPadding: 0.2,
      borderWidth: 0,
    },
  },
  xAxis: {
    categories: (props.data.items || []).map((item: StatisticItem) => item.label),
    crosshair: true,
    accessibility: {
      description: '',
    },
  },
  yAxis: {
    title: {
      text: '',
    },
  },

  series: [
    {
      name: t('home.graph.satisfaction.series_name'),
      type: 'column' as const,
      data: (props.data.items || []).map((item: StatisticItem, index: number) => ({
        y: Number(item.value),
        color: [
          'rgba(0, 191, 203, 1)',
          'rgba(0, 191, 203, 0.85)',
          'rgba(0, 191, 203, 0.7)',
          'rgba(0, 191, 203, 0.55)',
          'rgba(0, 191, 203, 0.4)',
          'rgba(0, 191, 203, 0.25)',
        ][index % 6],
      })),
    },
  ],
}));
</script>

<template>
  <div class="rounded-[14px] bg-white p-5 lg:p-4">
    <h5 class="font-semibold">{{ $t(props.data.title) || props.data.title }}</h5>
    <p class="text-sm text-neutral-700">{{ $t(props.data.subtitle) || props.data.subtitle }}</p>
    <ClientOnly>
      <Chart :options="chartOptions" class="mt-4" />
    </ClientOnly>
  </div>
</template>
