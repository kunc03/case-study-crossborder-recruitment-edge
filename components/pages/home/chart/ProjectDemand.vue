<script setup lang="ts">
import type { Statistic, StatisticItem } from '~/types/statistic';

const Chart = defineAsyncComponent(() => import('highcharts-vue').then((m) => m.Chart || m.default.Chart || m.default));

const { t } = useI18n();

const props = defineProps<{
  data: Statistic;
}>();

const chartOptions = computed(() => ({
  chart: {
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
  plotOptions: {
    series: {
      label: {
        connectorAllowed: false,
      },
      pointStart: Number(props.data.items?.[0]?.label || 2014),
    },
  },
  xAxis: {
    type: 'datetime' as const,
    tickInterval: 2 * 365 * 24 * 3600 * 1000,
  },
  yAxis: {
    title: {
      text: t('home.graph.demand.y_axis'),
    },
    tickInterval: 0.25,
    labels: {
      formatter() {
        return Number((this as { value: number | string }).value).toFixed(2);
      },
    },
  },
  colors: ['#00BFCB'],

  series: [
    {
      name: t('home.graph.demand.series_name'),
      type: 'line' as const,
      data: (props.data.items || []).map((item: StatisticItem) => ({
        x: String(item.label),
        y: Number(item.value),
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
