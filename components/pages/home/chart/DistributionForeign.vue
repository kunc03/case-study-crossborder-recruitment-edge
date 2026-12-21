<script setup lang="ts">
import type { Statistic, StatisticItem } from '~/types/statistic';

const Chart = defineAsyncComponent(() => import('highcharts-vue').then((m) => m.Chart || m.default.Chart || m.default));

const { t } = useI18n();

const props = defineProps<{
  data: Statistic;
}>();

const chartOptions = computed(() => ({
  chart: {
    type: 'pie' as const,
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
    enabled: true,
  },
  title: { text: '' },
  tooltip: {
    valueSuffix: '%',
  },
  plotOptions: {
    pie: {
      borderWidth: 0,
      colorByPoint: true,
      size: '100%',
      dataLabels: [
        {
          enabled: true,
          distance: 20,
        },
        {
          enabled: true,
          distance: -40,
          format: '{point.percentage:1f}%',
          style: {
            fontSize: '14px',
            textOutline: 'none',
            opacity: 0.7,
            color: '#FFFFFF',
          },
          filter: {
            operator: '>' as const,
            property: 'percentage',
            value: 5,
          },
        },
      ],
    },
  },
  colors: [
    'rgba(0, 191, 203, 1)',
    'rgba(0, 191, 203, 0.85)',
    'rgba(0, 191, 203, 0.7)',
    'rgba(0, 191, 203, 0.55)',
    'rgba(0, 191, 203, 0.4)',
    'rgba(0, 191, 203, 0.25)',
    'rgba(0, 191, 203, 0.1)',
  ],

  series: [
    {
      type: 'pie' as const,
      name: t('home.graph.distribution.series_name'),
      data: (props.data.items || []).map((item: StatisticItem) => [item.label, Number(item.value)]),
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
