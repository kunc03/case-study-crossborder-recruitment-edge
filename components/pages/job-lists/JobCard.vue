<script setup lang="ts">
import type { CompanyJob } from '~/types/job-lists';

const props = withDefaults(
  defineProps<{
    job: CompanyJob;
    // 'list' (default) = other-jobs list: card gets breathing room (padding)
    // with its own rounded, bordered image block. 'featured' = recommended-
    // jobs carousel: image flush to the card's edges, as before.
    variant?: 'featured' | 'list';
  }>(),
  { variant: 'list' },
);

// TODO: replace with a real inquiry/message count field once the API
// exposes one — kept at 0 so the layout is ready to wire up later.
// eslint-disable-next-line @typescript-eslint/no-unused-vars
const messageCount = computed(() => (props.job as CompanyJob & { message_count?: number }).message_count ?? 0);

const companyInitial = computed(() => (props.job.company_name || '?').trim().charAt(0));

// `company_logo` on the job (hydrated from the `companies` table by the
// job-lists service) is a Supabase Storage path, not a full URL — the same
// path shape used everywhere else the logo is shown (see header.vue,
// company-switcher.vue), so it needs the same `getImageUrl()` resolution to
// become a renderable `<img src>`.
const companyLogoUrl = computed(() => (props.job.company_logo ? getImageUrl(props.job.company_logo) : null));

// `job_name` is the structured "Job Title" (used by the sidebar's Job Title
// filter); `title` is the free-form listing headline. Dummy/test data often
// sets both to the same string, so we only show `job_name` as a separate
// eyebrow label when it actually adds information over the headline below.
const jobNameLabel = computed(() => {
  const jobName = props.job.job_name?.trim();
  const title = props.job.title?.trim();
  return jobName && jobName !== title ? jobName : null;
});

const locationLabel = computed(() => [props.job.prefecture, props.job.city].filter(Boolean).join(' ') || null);

const { t } = useI18n();

// `salary_start`/`salary_end` are stored as raw monthly yen amounts (see the
// job-posting form's own 250000/500000 placeholders) — shown as-is with a
// "/ month" suffix, matching the format used elsewhere in the app.
function formatYen(value?: number) {
  if (!value) return null;
  return `¥${value.toLocaleString()}`;
}

const salaryLabel = computed(() => {
  const start = formatYen(props.job.salary_start);
  const end = formatYen(props.job.salary_end);
  const perMonth = t('job_lists.per_month');
  if (start && end) return `${start} ~ ${end} ${perMonth}`;
  if (start) return `${start} ~ ${perMonth}`;
  if (end) return `~ ${end} ${perMonth}`;
  return null;
});
</script>

<template>
  <NuxtLink
    :to="`/job-lists/${job.id}`"
    class="group relative flex h-full flex-col rounded-lg bg-white transition-colors duration-200 hover:bg-neutral-50"
    :class="props.variant === 'list' ? 'p-3 sm:p-4' : 'overflow-hidden'"
  >
    <!-- No card-level border/shadow on either variant. 'list' gets its own
         rounded image block with a bottom border under it, plus a straight
         divider line under the whole card (see the <hr> at the bottom of
         this template) acting as the separator between list rows — an
         absolutely positioned line rather than a border-bottom on this
         rounded element, since a border here would curve to follow the
         rounded corners instead of running edge-to-edge straight; 'featured'
         stays borderless and flush edge-to-edge. -->
    <div
      class="relative aspect-[640/272] w-full shrink-0 overflow-hidden bg-neutral-100"
      :class="props.variant === 'list' ? 'rounded-lg' : ''"
    >
      <img
        v-if="job.image_banner"
        :src="job.image_banner"
        :alt="job.title"
        class="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
      />
      <GlobalImageNotFound v-else />
    </div>

    <!-- Content: a flex column filling the remaining card height, so the
         company footer below can be pinned to the bottom (mt-auto) instead
         of trailing right after whatever amount of text happens to be
         above it — this is what keeps every card the same height and the
         footers aligned when several sit side by side, e.g. in the
         recommended carousel. -->
    <div class="flex flex-1 flex-col" :class="props.variant === 'list' ? 'pt-4' : 'p-4 sm:p-5'">
      <!-- Tag + industry + entries -->
      <div class="mb-3 flex flex-wrap items-center gap-x-2 gap-y-1">
        <span v-if="job.industry" class="rounded-full bg-neutral-600 px-2.5 py-1 text-[12px] font-bold text-white">
          {{ job.industry }}
        </span>
        <span
          v-if="job.job_type"
          class="rounded-full border border-[#00B4C5] px-2.5 py-1 text-[12px] font-bold text-[#00B4C5]"
        >
          {{ job.job_type }}
        </span>
      </div>

      <p
        class="mb-3 line-clamp-2 min-h-[2.8em] text-[18px]! leading-snug font-extrabold text-neutral-900 group-hover:text-[#00B4C5]"
      >
        {{ job.title || job.job_name }}
      </p>

      <!-- Location + salary -->
      <div
        v-if="locationLabel || salaryLabel"
        class="mb-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-neutral-500"
      >
        <span v-if="locationLabel" class="flex items-center gap-1">
          <i class="pi pi-map-marker text-[11px]"></i>
          {{ locationLabel }}
        </span>
        <span v-if="salaryLabel" class="flex items-center gap-1">
          <i class="pi pi-wallet text-[11px]"></i>
          {{ salaryLabel }}
        </span>
      </div>

      <!-- Company + message count. mt-auto pins this to the bottom of the
           card regardless of how much (or little) text sits above it. -->
      <div class="mt-auto flex items-center justify-between gap-2">
        <div class="flex min-w-0 items-center gap-2">
          <div
            class="flex h-6 w-6 shrink-0 items-center justify-center overflow-hidden rounded-full bg-white text-[11px] font-bold text-neutral-900"
          >
            <img
              v-if="companyLogoUrl"
              :src="companyLogoUrl"
              :alt="job.company_name"
              class="h-full w-full object-cover"
            />
            <span v-else>{{ companyInitial }}</span>
          </div>
          <span class="truncate text-xs font-medium text-neutral-600 sm:text-sm">
            {{ job.company_name }}
          </span>
        </div>

        <!-- <div class="flex shrink-0 items-center gap-1 text-neutral-400">
          <i class="pi pi-comment text-xs"></i>
          <span class="text-xs font-medium">{{ messageCount }}</span>
        </div> -->
      </div>
    </div>

    <!-- Straight divider under the card, ignoring the rounded corners
         (a border-bottom on the rounded element above would curve at the
         ends instead of running flat edge-to-edge). Inset slightly on both
         sides — a full edge-to-edge line would run past where the rounded
         corners taper the card in, making it look wider than the card. -->
    <hr
      v-if="props.variant === 'list'"
      class="pointer-events-none absolute inset-x-2 bottom-0 h-px border-0 bg-neutral-200/80 group-hover:bg-transparent"
    />
  </NuxtLink>
</template>
