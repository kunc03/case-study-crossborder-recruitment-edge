<template>
  <div class="flex items-center gap-1 text-sm text-gray-600">
    <NuxtLink v-if="breadcrumbs.length > 1" :to="breadcrumbs[breadcrumbs.length - 2].link">
      <PButton variant="outlined" class="border-primary rounded-xl border px-2.5 py-2.5 font-semibold">
        <IconArrowLeft class="h-3 w-5 sm:h-5" />
      </PButton>
    </NuxtLink>

    <template v-for="(crumb, index) in breadcrumbs" :key="index">
      <NuxtLink
        v-if="crumb.link && index < breadcrumbs.length - 1"
        :to="crumb.link"
        class="ml-2 font-light hover:underline"
      >
        {{ t(crumb.label) }}
      </NuxtLink>
      <span v-else class="text-primary-500 ml-2 line-clamp-1 font-semibold">
        {{ index === breadcrumbs.length - 1 && customLastLabel ? customLastLabel : t(crumb.label) }}
      </span>

      <span v-if="index < breadcrumbs.length - 1" class="font-light">/</span>
    </template>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
const { t } = useI18n();

interface Crumb {
  label: string;
  link?: string;
}

const props = defineProps<{
  customLastLabel?: string;
}>();

const route = useRoute();

const defaultBreadcrumbs = computed<Crumb[]>(() => {
  const segments = route.path.split('/').filter(Boolean);
  let pathAccumulator = '';

  const crumbs: Crumb[] = [{ label: 'header.home', link: '/' }];

  segments.forEach((seg: string) => {
    pathAccumulator += `/${seg}`;
    crumbs.push({
      label: decodeURIComponent(seg)
        .replace(/-/g, ' ')
        .replace(/\b\w/g, (c) => c.toUpperCase()),
      link: pathAccumulator,
    });
  });

  return crumbs;
});

const metaBreadcrumbs = computed<Crumb[] | undefined>(() => {
  return route.meta?.breadcrumbs as Crumb[] | undefined;
});

const breadcrumbs = computed<Crumb[]>(() => {
  if (metaBreadcrumbs.value && metaBreadcrumbs.value.length > 0) {
    return metaBreadcrumbs.value;
  }
  return defaultBreadcrumbs.value;
});
</script>
