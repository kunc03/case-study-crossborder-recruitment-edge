<script lang="ts" setup>
import { computed, ref, reactive, watch } from 'vue';
import { storeToRefs } from 'pinia';
import IconSearch from '@/components/icon/Search.vue';
import IconFilter from '@/components/icon/Filter.vue';
import IconChevronRight from '@/components/icon/ChevronRight.vue';
import IconArrowLeft from '@/components/icon/ArrowLeft.vue';
import IconClose from '@/components/icon/Close.vue';
import prefectureData from '@/assets/data/prefectures.json';
import { useJobStore } from '@/stores/job';
import type { Job as JobType } from '~/types/job';

type TabType = 'recommended' | 'newest';

type JobCardItem = {
  id: string;
  title: string;
  company: string;
  companyId?: string;
  location: string;
  type: string;
  salaryLabel: string;
  postedDate: string;
  description: string;
  image?: string;
  tags: string[];
  salaryRange?: {
    range: string;
    description: string;
  };
  talentWeAreLooking?: {
    title: string;
    description: string;
  };
  benefits?: {
    title: string;
    description: string;
  };
  workingHours?: string;
  prefecture?: string;
  placeOfWork?: string;
  visa?: string;
  languageLevel?: string;
  salaryStart?: number;
  salaryEnd?: number;
  createdAt: Date;
};

type FilterForm = {
  minSalary: string;
  maxSalary: string;
  placeOfWork: string[];
  prefectures: string[];
  languageLevels: string[];
  visaTypes: string[];
};

const { t, locale } = useI18n();
const jobStore = useJobStore();
const { recommendedJobs: storeRecommendedJobs, recentJobs: storeRecentJobs } = storeToRefs(jobStore);
const activeTab = ref<TabType>('recommended');
const searchQuery = ref('');
const currentPage = ref(1);
const itemsPerPage = ref(10);
const perPageOptions = [
  { label: '10', value: 10 },
  { label: '20', value: 20 },
  { label: '50', value: 50 },
];
const createFilterForm = (): FilterForm => ({
  minSalary: '',
  maxSalary: '',
  placeOfWork: [],
  prefectures: [],
  languageLevels: [],
  visaTypes: [],
});
const filterForm = reactive<FilterForm>(createFilterForm());
const appliedFilters = ref<FilterForm>(createFilterForm());
const showFilterPanel = ref(false);
const placeOfWorkOptions = ['Hospital', 'Clinic', 'School', 'Day Care', 'Nursing Home', 'Software House'];
const languageOptions = ['N5', 'N4', 'N3', 'N2', 'N1'];
const visaOptions = ['Work Visa', 'Tokutei Ginou'];
const getLocalizedOption = (category: string, value: string) => {
  const keyMap: Record<string, string> = {
    Hospital: 'hospital',
    Clinic: 'clinic',
    School: 'school',
    'Day Care': 'day_care',
    'Nursing Home': 'nursing_home',
    'Software House': 'software_house',
    'Work Visa': 'work',
    'Tokutei Ginou': 'tokutei_ginou',
    'Takkukel Ginou': 'tokutei_ginou',
  };
  const key = keyMap[value];
  if (key) {
    return t(`job_portal.options.${category}.${key}`);
  }
  return value;
};
type PrefectureItem = {
  iso: string;
  prefecture_kanji: string;
  prefecture_romaji: string;
  prefecture_kana: string;
};
const prefectureOptions = prefectureData as PrefectureItem[];
const prefectureRomajiLookup = prefectureOptions.reduce<Record<string, string>>((acc, item) => {
  acc[item.prefecture_kanji] = item.prefecture_romaji;
  return acc;
}, {});

const currencyFormatter = new Intl.NumberFormat('ja-JP', {
  style: 'currency',
  currency: 'JPY',
  maximumFractionDigits: 0,
});

const formatCurrency = (value?: number | null) => {
  if (value == null || Number.isNaN(value)) return null;
  return currencyFormatter.format(value);
};

const formatSalaryLabel = (start?: number | null, end?: number | null) => {
  const startLabel = formatCurrency(start);
  const endLabel = formatCurrency(end);
  if (startLabel && endLabel) {
    return t('job_portal.labels.salary_range', { start: startLabel, end: endLabel });
  }
  if (startLabel) {
    return t('job_portal.labels.salary_from', { start: startLabel });
  }
  if (endLabel) {
    return t('job_portal.labels.salary_up_to', { end: endLabel });
  }
  return t('job_portal.labels.salary_not_disclosed');
};

const formatWorkingHours = (start?: string | null, end?: string | null) => {
  const format = (value?: string | null) => (value ? value.slice(0, 5) : '');
  const formattedStart = format(start);
  const formattedEnd = format(end);
  if (formattedStart && formattedEnd) {
    return `${formattedStart} - ${formattedEnd}`;
  }
  if (formattedStart) {
    // We could localize 'Start' but usually time range is fine as is
    return `${formattedStart} -`;
  }
  if (formattedEnd) {
    return `- ${formattedEnd}`;
  }
  return undefined;
};

const formatPostedDate = (date: Date) => {
  const diffMs = Date.now() - date.getTime();
  const minutes = Math.floor(diffMs / 60000);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);
  if (minutes < 1) return t('job_portal.labels.posted_just_now');
  if (minutes < 60) return t('job_portal.labels.posted_minutes', { count: minutes }, minutes);
  if (hours < 24) return t('job_portal.labels.posted_hours', { count: hours }, hours);
  return t('job_portal.labels.posted_days', { count: days }, days);
};

const combineUniqueTags = (job: JobType) => {
  const tags = [...(job.job_description_tag ?? []), ...(job.work_env_tag ?? []), ...(job.benefits_tag ?? [])];
  return Array.from(new Set(tags));
};

const mapJobToCard = (job: JobType): JobCardItem => {
  const createdAt = job.created_at ? new Date(job.created_at) : new Date();
  const validDate = Number.isNaN(createdAt.getTime()) ? new Date() : createdAt;

  // Use translated location if available
  const prefecture = job.prefecture;
  const city = job.city;
  const locationParts = [city, prefecture].filter(Boolean);
  const location = locationParts.join(', ') || t('job_portal.labels.fallback_location');

  const title = job.job_title || t('job_portal.labels.fallback_title');
  const company = job.companies?.company_name || t('job_portal.labels.fallback_company');

  // Use translated description
  const description = job.job_description?.trim() || t('job_portal.labels.fallback_description');

  // Use translated salary and condition descriptions
  const salaryRangeDescription =
    job.salary_description || job.remarks || job.recruitment_reason || t('job_portal.labels.fallback_description');

  // Use translated talent requirements
  const talentParts = [job.application_requirement, job.required_skill, job.preferred_skills, job.qualification].filter(
    (v, i, a) => v && a.indexOf(v) === i,
  ); // Unique non-empty values

  // Use translated benefits
  const benefitsParts = [
    job.benefits_description,
    job.bonus,
    job.recruitment_reason,
    ...(job.benefits_tag || []),
  ].filter((v, i, a) => v && a.indexOf(v) === i);

  const image = job.job_photos?.[0]?.image ?? job.companies?.company_logo ?? '/images/hero-news.svg';

  return {
    id: job.id?.toString() ?? '',
    title,
    company,
    companyId: job.companies?.id || undefined,
    location,
    type: job.job_type || job.contract || t('job_portal.labels.fallback_type'),
    salaryLabel: formatSalaryLabel(job.salary_start, job.salary_end),
    postedDate: formatPostedDate(validDate),
    description,
    image,
    tags: combineUniqueTags(job),
    salaryRange: {
      range: formatSalaryLabel(job.salary_start, job.salary_end),
      description: salaryRangeDescription,
    },
    talentWeAreLooking: talentParts.length
      ? {
          title: t('job_portal.detail.sections.talent'),
          description: talentParts.join(' • '),
        }
      : undefined,
    benefits: benefitsParts.length
      ? {
          title: t('job_portal.detail.condition_fields.benefits'),
          description: benefitsParts.join(' • '),
        }
      : undefined,
    workingHours: job.working_hours_desc || formatWorkingHours(job.working_hours_start, job.working_hours_end),
    prefecture: job.prefecture || undefined,
    placeOfWork: job.place_of_work || undefined,
    visa: job.visa_type || undefined,
    languageLevel: job.japanese_level || undefined,
    salaryStart: job.salary_start ?? undefined,
    salaryEnd: job.salary_end ?? undefined,
    createdAt: validDate,
  };
};

const recommendedJobs = ref<JobCardItem[]>([]);
const newestJobs = ref<JobCardItem[]>([]);

watch(
  storeRecommendedJobs,
  (jobs) => {
    recommendedJobs.value = jobs.map(mapJobToCard);
  },
  { immediate: true, deep: true },
);

watch(
  storeRecentJobs,
  (jobs) => {
    const sorted = [...jobs].sort((a, b) => {
      const aCreated = a.created_at ? new Date(a.created_at).getTime() : 0;
      const bCreated = b.created_at ? new Date(b.created_at).getTime() : 0;
      return bCreated - aCreated;
    });
    newestJobs.value = sorted.map(mapJobToCard);
  },
  { immediate: true, deep: true },
);

const recommendedCount = computed(() => recommendedJobs.value.length);
const newestCount = computed(() => newestJobs.value.length);

const parseFilterNumber = (value: string) => {
  if (!value) return null;
  const parsed = Number(value.replace(/,/g, ''));
  return Number.isNaN(parsed) ? null : parsed;
};

const matchesSearch = (job: JobCardItem) => {
  if (!searchQuery.value.trim()) return true;
  const query = searchQuery.value.toLowerCase();
  return [job.title, job.company, job.location, job.type, job.description]
    .filter(Boolean)
    .some((field) => field.toLowerCase().includes(query));
};

const matchesFilters = (job: JobCardItem) => {
  const { minSalary, maxSalary, placeOfWork, prefectures, languageLevels, visaTypes } = appliedFilters.value;
  const salaryMin = parseFilterNumber(minSalary);
  const salaryMax = parseFilterNumber(maxSalary);

  const checks: ((target: JobCardItem) => boolean)[] = [];

  if (salaryMin !== null) {
    checks.push((target) => target.salaryEnd !== undefined && target.salaryEnd >= salaryMin);
  }

  if (salaryMax !== null) {
    checks.push((target) => target.salaryStart !== undefined && target.salaryStart <= salaryMax);
  }

  if (placeOfWork.length) {
    checks.push((target) => !!target.placeOfWork && placeOfWork.includes(target.placeOfWork));
  }

  if (prefectures.length) {
    checks.push((target) => !!target.prefecture && prefectures.includes(target.prefecture));
  }

  if (languageLevels.length) {
    checks.push((target) => {
      if (!target.languageLevel) return false;
      return languageLevels.every((level) => level.toLowerCase() === target.languageLevel?.toLowerCase());
    });
  }

  if (visaTypes.length) {
    checks.push((target) => {
      if (!target.visa) return false;
      return visaTypes.every((visa) => target.visa?.toLowerCase().includes(visa.toLowerCase()));
    });
  }

  return checks.length === 0 || checks.every((check) => check(job));
};

const hasActiveFilters = computed(() => {
  const filters = appliedFilters.value;
  return (
    Boolean(searchQuery.value.trim()) ||
    Boolean(filters.minSalary) ||
    Boolean(filters.maxSalary) ||
    filters.placeOfWork.length > 0 ||
    filters.prefectures.length > 0 ||
    filters.languageLevels.length > 0 ||
    filters.visaTypes.length > 0
  );
});

const allJobs = computed(() => {
  const map = new Map<string, JobCardItem>();
  [...newestJobs.value, ...recommendedJobs.value].forEach((job) => {
    if (!map.has(job.id)) {
      map.set(job.id, job);
    }
  });
  return Array.from(map.values());
});

const baseJobs = computed(() => {
  if (searchQuery.value.trim()) {
    return allJobs.value;
  }
  return activeTab.value === 'recommended' ? recommendedJobs.value : newestJobs.value;
});
const filteredJobs = computed(() => baseJobs.value.filter((job) => matchesSearch(job) && matchesFilters(job)));
const paginatedJobs = computed(() => {
  const start = (currentPage.value - 1) * itemsPerPage.value;
  const end = start + itemsPerPage.value;
  return filteredJobs.value.slice(start, end);
});
const totalPages = computed(() => Math.ceil(filteredJobs.value.length / itemsPerPage.value));

const setActiveTab = (tab: TabType) => {
  activeTab.value = tab;
  currentPage.value = 1;
};

const handleSearch = () => {
  currentPage.value = 1;
};

const handleFilter = () => {
  showFilterPanel.value = true;
};

const handlePageChange = (page: number) => {
  currentPage.value = page;
};

const handlePerPageChange = (value: number | null) => {
  if (value) {
    itemsPerPage.value = value;
    currentPage.value = 1;
  }
};

watch(itemsPerPage, () => {
  if (currentPage.value > totalPages.value) {
    currentPage.value = 1;
  }
});

watch(searchQuery, () => {
  currentPage.value = 1;
});

watch(
  appliedFilters,
  () => {
    currentPage.value = 1;
  },
  { deep: true },
);

watch(filteredJobs, () => {
  if (currentPage.value > totalPages.value) {
    currentPage.value = totalPages.value || 1;
  }
});

const copyFilterForm = (source: FilterForm): FilterForm => ({
  minSalary: source.minSalary,
  maxSalary: source.maxSalary,
  placeOfWork: [...source.placeOfWork],
  prefectures: [...source.prefectures],
  languageLevels: [...source.languageLevels],
  visaTypes: [...source.visaTypes],
});

const toggleSelection = (list: string[], value: string) => {
  const index = list.indexOf(value);
  if (index >= 0) {
    list.splice(index, 1);
  } else {
    list.push(value);
  }
};

const closeFilterPanel = () => {
  showFilterPanel.value = false;
};

const applyFilters = () => {
  appliedFilters.value = copyFilterForm(filterForm);
  showFilterPanel.value = false;
};

const clearFilters = () => {
  const defaults = createFilterForm();
  Object.assign(filterForm, defaults);
  appliedFilters.value = copyFilterForm(defaults);
  searchQuery.value = '';
  currentPage.value = 1;
  showFilterPanel.value = false;
};

const filterSummary = computed(() => {
  const summaryParts: string[] = [];
  const { minSalary, maxSalary, placeOfWork, prefectures, languageLevels, visaTypes } = appliedFilters.value;

  if (minSalary || maxSalary) {
    const salaryLabel =
      minSalary && maxSalary ? `${minSalary} - ${maxSalary}` : minSalary ? `>= ${minSalary}` : `<= ${maxSalary}`;
    summaryParts.push(`${t('job_portal.filter_panel.salary_range')} ${salaryLabel}`);
  }

  if (placeOfWork.length) {
    const placeholders = placeOfWork.slice(0, 2).map((p) => getLocalizedOption('workplace', p));
    summaryParts.push(
      `${t('job_portal.filter_panel.place_of_work')} ${placeholders.join(', ')}${placeOfWork.length > 2 ? ` +${placeOfWork.length - 2}` : ''}`,
    );
  }

  if (prefectures.length) {
    const romajiPrefs = prefectures.map((kanji) => prefectureRomajiLookup[kanji] || kanji);
    const prefix = romajiPrefs.slice(0, 2).join(', ');
    summaryParts.push(
      `${t('job_portal.filter_panel.prefecture')} ${prefix}${prefectures.length > 2 ? ` +${prefectures.length - 2}` : ''}`,
    );
  }

  if (languageLevels.length) {
    summaryParts.push(`${t('job_portal.filter_panel.language_level')} ${languageLevels.join(', ')}`);
  }

  if (visaTypes.length) {
    const localizedVisas = visaTypes.map((v) => getLocalizedOption('visa', v));
    summaryParts.push(`${t('job_portal.filter_panel.visa_type')} ${localizedVisas.join(', ')}`);
  }

  return summaryParts.join(' • ');
});

const filterBarWidthClass = computed(() => {
  return filterSummary.value ? 'max-w-[430px]' : 'max-w-[640px] lg:max-w-[640px]';
});
</script>

<template>
  <div class="rounded-xl bg-white p-5">
    <!-- Header -->
    <div class="mb-6 flex items-center gap-3 border-b border-gray-200 pb-4">
      <IconSearch class="h-6 w-6 flex-shrink-0 text-gray-600" />
      <p class="text-2xl font-bold text-gray-700">{{ $t('job_portal.search_title') }}</p>
    </div>

    <div class="mb-6 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
      <!-- Search Bar -->
      <div class="flex w-full flex-row flex-wrap items-stretch gap-0">
        <div class="flex min-w-0 flex-1 items-center gap-3 rounded-xl border border-gray-400 px-4 py-3">
          <IconSearch class="h-5 w-5 flex-shrink-0 text-gray-400" />
          <input
            v-model="searchQuery"
            type="text"
            :placeholder="$t('job_portal.search_placeholder')"
            class="flex-1 bg-transparent text-base text-black placeholder:text-gray-400 focus:outline-none"
            @keyup.enter="handleSearch"
          />
        </div>
      </div>

      <!-- Filter Bar -->
      <button
        :class="[
          'flex w-full cursor-pointer flex-nowrap items-center justify-between rounded-xl border border-gray-400 px-4 py-3 text-white transition-colors lg:w-auto lg:min-w-[340px] lg:px-5',
          filterBarWidthClass,
        ]"
        type="button"
        @click="handleFilter"
      >
        <div class="flex items-center gap-3">
          <IconFilter class="h-5 w-5 flex-shrink-0 text-gray-400" />
          <div class="flex flex-col text-left">
            <span v-if="!filterSummary" class="text-base text-gray-400">{{ $t('job_portal.filter_button') }}</span>
            <span
              v-if="filterSummary"
              class="text-primary-500 max-w-[200px] overflow-hidden text-xs font-semibold text-ellipsis whitespace-nowrap"
            >
              {{ filterSummary }}
            </span>
          </div>
        </div>
        <IconChevronRight class="h-5 w-5 flex-shrink-0 text-gray-900" />
      </button>
    </div>

    <!-- Mobile Filter Panel -->
    <div v-if="showFilterPanel" class="fixed inset-0 z-40 flex flex-col bg-white lg:hidden">
      <div class="flex items-center gap-3 border-b border-gray-200 px-4 py-4">
        <button type="button" class="text-gray-600" @click="closeFilterPanel">
          <IconArrowLeft class="h-5 w-5" />
        </button>
        <h3 class="text-lg font-semibold text-black">{{ $t('job_portal.filter_panel.title') }}</h3>
      </div>

      <div class="flex flex-1 flex-col overflow-y-auto px-4 py-5 text-black">
        <div class="space-y-6">
          <p class="text-xl font-semibold text-gray-900">{{ $t('job_portal.filter_panel.title') }}</p>
          <div>
            <p class="text-primary-400 text-sm font-semibold tracking-wide uppercase">
              {{ $t('job_portal.filter_panel.salary_range') }}
            </p>
            <div class="mt-3 space-y-3">
              <input
                v-model="filterForm.minSalary"
                type="text"
                :placeholder="$t('job_portal.filter_panel.min_salary')"
                class="focus:border-primary-500 w-full rounded-2xl border border-gray-200 bg-white px-4 py-3 text-sm text-black placeholder:text-gray-400 focus:outline-none"
              />
              <input
                v-model="filterForm.maxSalary"
                type="text"
                :placeholder="$t('job_portal.filter_panel.max_salary')"
                class="focus:border-primary-500 w-full rounded-2xl border border-gray-200 bg-white px-4 py-3 text-sm text-black placeholder:text-gray-400 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <p class="text-primary-400 text-sm font-semibold tracking-wide uppercase">
              {{ $t('job_portal.filter_panel.place_of_work') }}
            </p>
            <div class="mt-3 grid grid-cols-2 gap-3 text-xs">
              <label
                v-for="place in placeOfWorkOptions"
                :key="place"
                class="flex cursor-pointer items-center gap-3 px-3 py-3"
              >
                <input
                  type="checkbox"
                  :value="place"
                  class="peer sr-only"
                  :checked="filterForm.placeOfWork.includes(place)"
                  @change="toggleSelection(filterForm.placeOfWork, place)"
                />
                <span
                  class="peer-checked:border-primary-500 peer-checked:bg-primary-500 flex h-[22px] w-[22px] items-center justify-center rounded border border-gray-400 bg-white text-xs font-semibold text-transparent transition peer-checked:text-white"
                >
                  <span v-if="filterForm.placeOfWork.includes(place)" aria-hidden="true">✓</span>
                </span>
                <span class="text-left text-sm text-black">{{ place }}</span>
              </label>
            </div>
          </div>

          <div>
            <p class="text-primary-400 text-sm font-semibold tracking-wide uppercase">
              {{ $t('job_portal.filter_panel.prefecture') }}
            </p>
            <div class="mt-3 grid grid-cols-2 gap-2 text-xs">
              <label
                v-for="pref in prefectureOptions"
                :key="pref.iso"
                class="flex cursor-pointer items-center gap-3 px-3 py-2"
              >
                <input
                  type="checkbox"
                  :value="pref.prefecture_kanji"
                  class="peer sr-only"
                  :checked="filterForm.prefectures.includes(pref.prefecture_kanji)"
                  @change="toggleSelection(filterForm.prefectures, pref.prefecture_kanji)"
                />
                <span
                  class="peer-checked:border-primary-500 peer-checked:bg-primary-500 flex h-[22px] w-[22px] items-center justify-center rounded border border-gray-400 bg-white text-xs font-semibold text-transparent transition peer-checked:text-white"
                >
                  <span v-if="filterForm.prefectures.includes(pref.prefecture_kanji)" aria-hidden="true"> ✓ </span>
                </span>
                <span class="text-sm text-black">{{ pref.prefecture_romaji }}</span>
              </label>
            </div>
          </div>

          <div>
            <p class="text-primary-400 text-sm font-semibold tracking-wide uppercase">
              {{ $t('job_portal.filter_panel.language_level') }}
            </p>
            <div class="mt-3 grid grid-cols-2 gap-3">
              <label
                v-for="level in languageOptions"
                :key="level"
                class="flex cursor-pointer items-center gap-3 px-3 py-2 text-xs font-semibold"
              >
                <input
                  type="checkbox"
                  :value="level"
                  class="peer sr-only"
                  :checked="filterForm.languageLevels.includes(level)"
                  @change="toggleSelection(filterForm.languageLevels, level)"
                />
                <span
                  class="peer-checked:border-primary-500 peer-checked:bg-primary-500 flex h-[22px] w-[22px] items-center justify-center rounded border border-gray-400 bg-white text-xs font-semibold text-transparent transition peer-checked:text-white"
                >
                  <span v-if="filterForm.languageLevels.includes(level)" aria-hidden="true">✓</span>
                </span>
                <span class="text-black">{{ level }}</span>
              </label>
            </div>
          </div>

          <div>
            <p class="text-primary-400 text-sm font-semibold tracking-wide uppercase">
              {{ $t('job_portal.filter_panel.visa_type') }}
            </p>
            <div class="mt-3 grid grid-cols-2 gap-3">
              <label
                v-for="visa in visaOptions"
                :key="visa"
                class="flex cursor-pointer items-center gap-3 px-3 py-2 text-xs font-semibold"
              >
                <input
                  type="checkbox"
                  :value="visa"
                  class="peer sr-only"
                  :checked="filterForm.visaTypes.includes(visa)"
                  @change="toggleSelection(filterForm.visaTypes, visa)"
                />
                <span
                  class="peer-checked:border-primary-500 peer-checked:bg-primary-500 flex h-[22px] w-[22px] items-center justify-center rounded border border-gray-400 bg-white text-xs font-semibold text-transparent transition peer-checked:text-white"
                >
                  <span v-if="filterForm.visaTypes.includes(visa)" aria-hidden="true">✓</span>
                </span>
                <span class="text-black">{{ getLocalizedOption('visa', visa) }}</span>
              </label>
            </div>
          </div>
        </div>
      </div>

      <div class="border-t border-gray-200 px-4 py-4">
        <div class="flex gap-3">
          <button
            type="button"
            class="flex-1 rounded-2xl border border-gray-300 px-4 py-3 text-sm font-semibold text-gray-700"
            @click="clearFilters"
          >
            {{ $t('job_portal.filter_panel.clear_filter') }}
          </button>
          <button
            type="button"
            class="bg-primary-500 flex-1 rounded-2xl px-4 py-3 text-sm font-semibold text-white"
            @click="applyFilters"
          >
            {{ $t('job_portal.filter_panel.apply_filter') }}
          </button>
        </div>
      </div>
    </div>

    <div v-if="showFilterPanel" class="fixed inset-0 z-50 hidden items-start justify-end lg:flex">
      <div class="absolute inset-0 bg-black/40" @click="closeFilterPanel"></div>
      <div
        class="relative top-1/2 h-[96%] w-full max-w-[835px] -translate-y-1/2 overflow-y-auto bg-white px-6 py-6 shadow-[0_15px_50px_rgba(0,0,0,0.3)] lg:mr-4"
      >
        <div class="flex items-center justify-between border-b border-gray-200 pb-3">
          <h3 class="text-lg font-semibold text-black">{{ $t('job_portal.filter_panel.title') }}</h3>
          <button type="button" class="text-gray-600" @click="closeFilterPanel">
            <IconClose class="h-5 w-5" />
          </button>
        </div>

        <div class="mt-4 space-y-6 text-black">
          <div>
            <p class="text-primary-400 text-sm font-semibold tracking-wide uppercase">
              {{ $t('job_portal.filter_panel.salary_range') }}
            </p>
            <div class="mt-3 space-y-3 lg:flex lg:flex-row lg:items-center lg:gap-3 lg:space-y-0">
              <input
                v-model="filterForm.minSalary"
                type="text"
                :placeholder="$t('job_portal.filter_panel.min_salary')"
                class="focus:border-primary-500 w-full rounded-2xl border border-gray-200 bg-white px-4 py-3 text-sm placeholder:text-gray-400 focus:outline-none"
              />
              <div class="hidden lg:flex">-</div>
              <input
                v-model="filterForm.maxSalary"
                type="text"
                :placeholder="$t('job_portal.filter_panel.max_salary')"
                class="focus:border-primary-500 w-full rounded-2xl border border-gray-200 bg-white px-4 py-3 text-sm placeholder:text-gray-400 focus:outline-none"
              />
            </div>
          </div>

          <div class="hidden">
            <p class="text-primary-400 text-sm font-semibold tracking-wide uppercase">
              {{ $t('job_portal.filter_panel.place_of_work') }}
            </p>
            <div class="mt-3 grid grid-cols-2 gap-3 text-xs lg:grid-cols-5">
              <label
                v-for="place in placeOfWorkOptions"
                :key="place"
                class="flex cursor-pointer items-center gap-3 px-3 py-3"
              >
                <input
                  type="checkbox"
                  :value="place"
                  class="peer sr-only"
                  :checked="filterForm.placeOfWork.includes(place)"
                  @change="toggleSelection(filterForm.placeOfWork, place)"
                />
                <span
                  class="peer-checked:border-primary-500 peer-checked:bg-primary-500 flex h-[22px] w-[22px] items-center justify-center rounded border border-gray-400 bg-white text-xs font-semibold text-transparent transition peer-checked:text-white"
                >
                  <span v-if="filterForm.placeOfWork.includes(place)" aria-hidden="true">✓</span>
                </span>
                <span class="text-left text-sm text-black">{{ getLocalizedOption('workplace', place) }}</span>
              </label>
            </div>
          </div>

          <div>
            <p class="text-primary-400 text-sm font-semibold tracking-wide uppercase">
              {{ $t('job_portal.filter_panel.prefecture') }}
            </p>
            <div class="mt-3 grid grid-cols-2 gap-2 text-xs lg:grid-cols-5">
              <label
                v-for="pref in prefectureOptions"
                :key="pref.iso"
                class="flex cursor-pointer items-center gap-3 px-3 py-2"
              >
                <input
                  type="checkbox"
                  :value="pref.prefecture_kanji"
                  class="peer sr-only"
                  :checked="filterForm.prefectures.includes(pref.prefecture_kanji)"
                  @change="toggleSelection(filterForm.prefectures, pref.prefecture_kanji)"
                />
                <span
                  class="peer-checked:border-primary-500 peer-checked:bg-primary-500 flex h-[22px] w-[22px] items-center justify-center rounded border border-gray-400 bg-white text-xs font-semibold text-transparent transition peer-checked:text-white"
                >
                  <span v-if="filterForm.prefectures.includes(pref.prefecture_kanji)" aria-hidden="true"> ✓ </span>
                </span>
                <span class="text-sm text-black">{{ pref.prefecture_romaji }}</span>
              </label>
            </div>
          </div>

          <div>
            <p class="text-primary-400 text-sm font-semibold tracking-wide uppercase">
              {{ $t('job_portal.filter_panel.language_level') }}
            </p>
            <div class="mt-3 grid grid-cols-2 gap-3 lg:grid-cols-5">
              <label
                v-for="level in languageOptions"
                :key="level"
                class="flex cursor-pointer items-center gap-3 px-3 py-2 text-xs font-semibold"
              >
                <input
                  type="checkbox"
                  :value="level"
                  class="peer sr-only"
                  :checked="filterForm.languageLevels.includes(level)"
                  @change="toggleSelection(filterForm.languageLevels, level)"
                />
                <span
                  class="peer-checked:border-primary-500 peer-checked:bg-primary-500 flex h-[22px] w-[22px] items-center justify-center rounded border border-gray-400 bg-white text-xs font-semibold text-transparent transition peer-checked:text-white"
                >
                  <span v-if="filterForm.languageLevels.includes(level)" aria-hidden="true">✓</span>
                </span>
                <span class="text-black">{{ level }}</span>
              </label>
            </div>
          </div>

          <div class="hidden">
            <p class="text-primary-400 text-sm font-semibold tracking-wide uppercase">
              {{ $t('job_portal.filter_panel.visa_type') }}
            </p>
            <div class="mt-3 grid grid-cols-2 gap-3 lg:grid-cols-5">
              <label
                v-for="visa in visaOptions"
                :key="visa"
                class="flex cursor-pointer items-center gap-3 px-3 py-2 text-xs font-semibold"
              >
                <input
                  type="checkbox"
                  :value="visa"
                  class="peer sr-only"
                  :checked="filterForm.visaTypes.includes(visa)"
                  @change="toggleSelection(filterForm.visaTypes, visa)"
                />
                <span
                  class="peer-checked:border-primary-500 peer-checked:bg-primary-500 flex h-[22px] w-[22px] items-center justify-center rounded border border-gray-400 bg-white text-xs font-semibold text-transparent transition peer-checked:text-white"
                >
                  <span v-if="filterForm.visaTypes.includes(visa)" aria-hidden="true">✓</span>
                </span>
                <span class="text-black">{{ visa }}</span>
              </label>
            </div>
          </div>
        </div>

        <div class="mt-8 border-t border-gray-200 px-4 py-4">
          <div class="flex gap-3">
            <button
              type="button"
              class="flex-1 rounded-2xl border border-gray-300 px-4 py-3 text-sm font-semibold text-gray-700"
              @click="clearFilters"
            >
              {{ $t('job_portal.filter_panel.clear_filter') }}
            </button>
            <button
              type="button"
              class="bg-primary-500 flex-1 rounded-2xl px-4 py-3 text-sm font-semibold text-white"
              @click="applyFilters"
            >
              {{ $t('job_portal.filter_panel.apply_filter') }}
            </button>
          </div>
        </div>
      </div>
    </div>
    <div v-if="!hasActiveFilters" class="mb-6 flex border-b border-gray-200">
      <button
        class="relative flex flex-1 items-center justify-center gap-2 pb-4 transition-colors"
        :class="activeTab === 'recommended' ? 'text-primary-500' : 'text-gray-400'"
        @click="setActiveTab('recommended')"
      >
        <span class="text-base font-semibold">{{ $t('job_portal.tabs.recommended') }}</span>
        <span
          class="flex min-w-[24px] items-center justify-center rounded-full px-1.5 py-0.5 text-xs font-semibold"
          :class="activeTab === 'recommended' ? 'bg-primary-100 text-primary-500' : 'bg-gray-100 text-gray-400'"
        >
          {{ recommendedCount }}
        </span>
        <div v-if="activeTab === 'recommended'" class="bg-primary-500 absolute right-0 bottom-0 left-0 h-1"></div>
      </button>
      <button
        class="relative flex flex-1 items-center justify-center gap-2 pb-4 transition-colors"
        :class="activeTab === 'newest' ? 'text-primary-500' : 'text-gray-400'"
        @click="setActiveTab('newest')"
      >
        <span class="text-base font-semibold">{{ $t('job_portal.tabs.newest') }}</span>
        <span
          class="flex min-w-[24px] items-center justify-center rounded-full px-1.5 py-0.5 text-xs font-semibold"
          :class="activeTab === 'newest' ? 'bg-primary-100 text-primary-500' : 'bg-gray-100 text-gray-400'"
        >
          {{ newestCount }}
        </span>
        <div v-if="activeTab === 'newest'" class="bg-primary-500 absolute right-0 bottom-0 left-0 h-1"></div>
      </button>
    </div>

    <div v-if="hasActiveFilters" class="mb-4 text-sm font-medium text-gray-600">
      {{ $t('job_portal.labels.matches', { count: filteredJobs.length }) }}
    </div>
    <div
      v-if="hasActiveFilters && filteredJobs.length === 0"
      class="mb-6 flex min-h-[360px] flex-col items-center justify-center gap-6 rounded-[30px] border border-dashed border-gray-200 bg-white py-16 text-center shadow-sm"
    >
      <img src="/images/no-data.svg" alt="No data" class="h-44 w-44 object-contain" />
      <p class="text-2xl font-semibold text-gray-900">{{ $t('job_portal.labels.no_data') }}</p>
      <p class="max-w-[400px] text-sm text-gray-500">{{ $t('job_portal.labels.no_data_description') }}</p>
    </div>

    <!-- Job Cards -->
    <div class="space-y-4">
      <PagesJobPortalJobCard v-for="job in paginatedJobs" :key="`${job.id}-${locale}`" :job="job" />
    </div>

    <!-- Pagination -->
    <div v-if="filteredJobs.length > 0" class="mt-8 flex flex-col items-center gap-4">
      <!-- Dropdown Per Page -->
      <div class="flex items-center gap-3">
        <span class="text-sm text-gray-600">{{ $t('job_portal.labels.show') }}</span>
        <PDropdown
          v-model="itemsPerPage"
          :options="perPageOptions"
          option-label="label"
          option-value="value"
          class="w-24"
          @update:model-value="handlePerPageChange"
        />
        <span class="text-sm text-gray-600">{{ $t('job_portal.labels.per_page') }}</span>
      </div>

      <!-- Pagination Controls -->
      <GlobalCustomPaginator
        :total-records="filteredJobs.length"
        :rows="itemsPerPage"
        :page-link-size="3"
        @page="handlePageChange"
      />
    </div>
  </div>
</template>

<style scoped></style>
