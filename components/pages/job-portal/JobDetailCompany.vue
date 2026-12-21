<script setup lang="ts">
import { ref, onMounted } from 'vue';
import IconBriefcase from '@/components/icon/Briefcase.vue';
import IconMarker from '@/components/icon/Marker.vue';
import IconCategory from '@/components/icon/Category.vue';
import IconFacebook from '@/components/icon/Facebook.vue';
import IconLinkedIn from '@/components/icon/LinkedIn.vue';
import IconInstagram from '@/components/icon/Instagram.vue';
import { useFaqStore } from '~/stores/faq';
import type { ComponentPublicInstance } from 'vue';

interface PanelInstance extends ComponentPublicInstance {
  toggle: (event: unknown) => void;
}

interface CompanyInfo {
  id: string;
  name: string;
  logo: string;
  description: string;
  employees: string;
  industry: string;
  website: string;
  founded: string;
  stats: {
    jobs: number;
    address: string;
    category: string;
  };
  profile: string;
  mapImage: string;
  mapUrl: string;
}

const props = defineProps<{
  company: CompanyInfo;
}>();

const faqStore = useFaqStore();
const { getAllFaqOnly } = faqStore;
const { faq } = storeToRefs(faqStore);

const { t, locale } = useI18n();

const panels = ref([]);
const panelStates = ref<boolean[]>([]);

const togglePanel = (index: number) => {
  panelStates.value[index] = !panelStates.value[index];
  const panel = panels.value[index] as unknown as PanelInstance;
  if (panel && typeof panel.toggle === 'function') {
    panel.toggle(null);
  }
};

const convertToPublicMapUrl = (url: string): string => {
  try {
    const urlObj = new URL(url);
    const params = new URLSearchParams(urlObj.search);

    const query = params.get('q');

    if (query) {
      return `https://www.google.com/maps/search/?api=1&query=${query}`;
    }

    return '#';
  } catch (error) {
    console.error('Invalid URL', error);
    return '#';
  }
};

onMounted(async () => {
  await getAllFaqOnly(locale.value);
  console.log(props.company);
});

watch(locale, async (newLocale) => {
  await getAllFaqOnly(newLocale);
});
</script>

<template>
  <section id="office-information" class="space-y-6 rounded-3xl bg-white p-6 text-gray-800">
    <p class="text-primary-500 text-xl font-semibold">{{ $t('job_portal.detail.sections.office_info') }}</p>
    <div class="rounded-2xl bg-neutral-50 p-6">
      <!-- Company Header with Social Icons -->
      <div class="flex flex-col gap-4">
        <div class="flex flex-row items-start gap-4">
          <div
            class="flex h-14 w-14 flex-shrink-0 items-center justify-center overflow-hidden rounded-full bg-blue-100"
          >
            <img v-if="company.logo" :src="company.logo" :alt="company.name" class="h-full w-full object-contain" />
            <span v-else class="text-primary-600 text-lg font-bold">{{
              company.name ? company.name.charAt(0) : 'C'
            }}</span>
          </div>
          <div class="flex flex-col gap-1">
            <div class="flex flex-col gap-1">
              <h3 class="text-xl font-semibold text-gray-900">{{ company.name }}</h3>
              <p class="text-sm text-gray-600">{{ $t('job_portal.detail.company.website_link') }}</p>
            </div>
            <div class="flex items-center gap-3">
              <a
                href="#"
                target="_blank"
                rel="noopener noreferrer"
                class="transition-transform hover:scale-110"
                aria-label="Facebook"
              >
                <IconFacebook />
              </a>
              <a
                href="#"
                target="_blank"
                rel="noopener noreferrer"
                class="transition-transform hover:scale-110"
                aria-label="LinkedIn"
              >
                <IconLinkedIn />
              </a>
              <a
                href="#"
                target="_blank"
                rel="noopener noreferrer"
                class="transition-transform hover:scale-110"
                aria-label="Instagram"
              >
                <IconInstagram />
              </a>
            </div>
          </div>
        </div>
        <!-- Social Icons -->
      </div>

      <!-- Stats - Mobile (Card Layout) -->
      <div class="mt-6 space-y-3 lg:hidden">
        <div class="rounded-2xl border border-gray-200 bg-white px-4 py-3">
          <p class="text-xs font-medium tracking-wide text-gray-500 uppercase">
            {{ $t('job_portal.detail.company.total_jobs') }}
          </p>
          <p class="text-xl font-semibold text-gray-900">{{ company.stats.jobs }}</p>
        </div>
        <div class="rounded-2xl border border-gray-200 bg-white px-4 py-3">
          <p class="text-xs font-medium tracking-wide text-gray-500 uppercase">
            {{ $t('job_portal.detail.company.category') }}
          </p>
          <p class="text-sm text-gray-800">{{ company.stats.category }}</p>
        </div>
        <div class="rounded-2xl border border-gray-200 bg-white px-4 py-3">
          <p class="text-xs font-medium tracking-wide text-gray-500 uppercase">
            {{ $t('job_portal.detail.company.address') }}
          </p>
          <p class="text-sm text-gray-800">{{ company.stats.address }}</p>
        </div>
      </div>

      <!-- Stats - Desktop (Horizontal Layout with Dividers) -->
      <div class="mt-6 hidden items-start gap-0 divide-x divide-gray-300 lg:flex">
        <!-- Total Job -->
        <div class="flex flex-col gap-0.5 pr-8">
          <div class="flex items-center gap-2">
            <IconBriefcase class="h-5 w-5 text-[#78AB02]" />
            <span class="text-sm text-gray-500">{{ $t('job_portal.detail.company.total_jobs') }}</span>
          </div>
          <span class="pl-7 text-sm font-semibold text-gray-900">{{ company.stats.jobs }}</span>
        </div>
        <!-- Category -->
        <div class="flex flex-col gap-0.5 px-8">
          <div class="flex items-center gap-2">
            <IconCategory class="text-primary-500 h-5 w-5 fill-current" />
            <span class="text-sm text-gray-500">{{ $t('job_portal.detail.company.category') }}</span>
          </div>
          <span class="pl-7 text-sm font-semibold text-gray-900">{{ company.stats.category }}</span>
        </div>
        <!-- Address -->
        <div class="flex flex-col gap-0.5 pl-8">
          <div class="flex items-center gap-2">
            <IconMarker class="h-5 w-5 text-[#78AB02]" />
            <span class="text-sm text-gray-500">{{ $t('job_portal.detail.company.address') }}</span>
          </div>
          <span class="pl-7 text-sm text-gray-900">{{ company.stats.address }}</span>
        </div>
      </div>

      <!-- Company Profile -->
      <div class="mt-6 space-y-3">
        <div class="text-primary-600 flex items-center gap-2 text-base font-semibold">
          <IconBuildings class="h-6 w-6" />
          <span>{{ $t('job_portal.detail.company.profile') }}</span>
        </div>
        <p class="text-sm leading-relaxed text-gray-700">
          {{ company.profile }}
          <a href="#" class="text-primary-500 hover:text-primary-600 ml-1 font-medium">{{
            $t('job_portal.detail.company.read_more')
          }}</a>
        </p>
      </div>

      <div class="mt-6 flex justify-start">
        <NuxtLink :to="`/company/${company.id}`">
          <PButton
            :label="$t('job_portal.detail.company.view_button')"
            class="bg-primary-600 hover:bg-primary-700 px-8 py-3 text-white"
          />
        </NuxtLink>
      </div>
    </div>

    <div class="space-y-3">
      <div class="text-primary-500 text-base font-semibold">{{ $t('job_portal.detail.sections.location') }}</div>
      <div class="relative">
        <iframe
          :src="company.mapUrl"
          class="h-[220px] w-full rounded-2xl border-0 lg:h-[400px]"
          referrerpolicy="no-referrer-when-downgrade"
          allowfullscreen
          loading="lazy"
        ></iframe>
        <div class="absolute top-3 right-3 flex items-center gap-2 rounded-lg bg-white px-3 py-2 shadow-md">
          <svg class="h-5 w-5 text-gray-700" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="2"
              d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7"
            />
          </svg>
          <span class="text-sm font-medium text-gray-700">{{ $t('job_portal.detail.company.open_maps') }}</span>
        </div>
      </div>
      <a
        :href="convertToPublicMapUrl(company.mapUrl)"
        target="_blank"
        rel="noopener noreferrer"
        class="border-primary-500 text-primary-500 hover:border-primary-600 hover:text-primary-600 flex w-full items-center justify-center gap-2 rounded-xl border px-6 py-3 text-sm font-semibold transition-colors lg:mx-auto lg:w-fit"
      >
        <span>{{ $t('job_portal.detail.company.google_maps') }}</span>
        <svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path
            stroke-linecap="round"
            stroke-linejoin="round"
            stroke-width="2"
            d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14"
          />
        </svg>
      </a>
    </div>

    <!-- FAQ Section -->
    <div v-if="faq && faq.length > 0" class="space-y-4">
      <p class="text-primary-500 text-xl font-semibold">{{ $t('job_portal.faq.title') }}</p>
      <p class="text-sm text-gray-600 lg:hidden">{{ $t('job_portal.faq.description') }}</p>
      <div class="mt-6 flex flex-col gap-6">
        <PPanel
          v-for="(item, index) in faq.slice(0, 6)"
          :key="index"
          ref="panels"
          toggleable
          collapsed
          pt:root:class="!rounded-[10px]"
        >
          <template #header>
            <div class="flex w-full cursor-pointer items-center justify-between" @click="togglePanel(index)">
              <h4 class="!text-base font-semibold md:!text-lg">
                {{ item.question }}
              </h4>
              <i
                :class="[
                  'pi transition-transform duration-300',
                  panelStates[index] ? 'pi-chevron-up' : 'pi-chevron-down',
                ]"
              ></i>
            </div>
          </template>

          <p class="mt-2 text-sm">
            {{ item.answer }}
          </p>
        </PPanel>
      </div>
    </div>
  </section>
</template>
