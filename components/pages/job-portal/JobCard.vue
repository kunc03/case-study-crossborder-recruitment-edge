<script lang="ts" setup>
import { computed, onMounted } from 'vue';
import { storeToRefs } from 'pinia';
import IconChevronDown from '@/components/icon/ChevronDown.vue';
import IconShare from '@/components/icon/Share.vue';
import IconBookmark from '@/components/icon/Bookmark.vue';
import IconClock from '@/components/icon/Clock.vue';
import { PAGE } from '~/types/auth';
import { useAuthStore } from '~/stores/auth';
import { useJobStore } from '~/stores/job';
import { usePermission } from '~/composables/usePermission';

type JobCardDetails = {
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
  tags?: string[];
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
};

const props = defineProps<{
  job: JobCardDetails;
}>();

const authStore = useAuthStore();
const jobStore = useJobStore();
const { isAuthenticated, user } = storeToRefs(authStore);
const { can } = usePermission();

const isSalaryExpanded = ref(false);
const isTalentExpanded = ref(false);
const isBenefitsExpanded = ref(false);

const isBookmarked = computed(() => {
  return jobStore.isJobArchived(props.job.id);
});

const toggleSalary = () => {
  isSalaryExpanded.value = !isSalaryExpanded.value;
};

const toggleTalent = () => {
  isTalentExpanded.value = !isTalentExpanded.value;
};

const toggleBenefits = () => {
  isBenefitsExpanded.value = !isBenefitsExpanded.value;
};

const toggleBookmark = async () => {
  if (!isAuthenticated.value) {
    authStore.showModal(PAGE.LOGIN);
    return;
  }

  const userId = user.value?.id as string;
  if (userId) {
    await jobStore.toggleArchiveJob(props.job.id, userId);
  }
};

const handleShare = () => {
  if (navigator.share) {
    navigator.share({
      title: props.job.title,
      text: `${props.job.title} at ${props.job.company}`,
      url: window.location.href,
    });
  } else {
    navigator.clipboard.writeText(window.location.href);
  }
};

const handleNavigation = () => {
  // Allow viewing job details without login
  navigateTo(`/job/${props.job.id}`);
};

const handleApplyNow = () => {
  // Navigate to job detail page
  navigateTo(`/job/${props.job.id}`);
};

onMounted(async () => {
  // Fetch archived jobs if user is authenticated
  if (isAuthenticated.value && user.value?.id) {
    await jobStore.fetchArchivedJobs(user.value.id as string);
  }
});
</script>

<template>
  <div
    class="hover:border-primary-500 hover:shadow-primary-100 relative cursor-pointer overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm transition-all hover:shadow-lg"
    @click="handleNavigation"
  >
    <!-- Desktop Layout (lg and above): Image + Tags on left, Content on right -->
    <div class="flex flex-col lg:flex-row">
      <!-- Left Side: Image and Tags (lg and above) -->
      <div class="p-6 lg:w-[280px] lg:flex-shrink-0">
        <!-- Job Image - Landscape on desktop -->
        <div v-if="job.image" class="h-[200px] w-full overflow-hidden rounded-lg lg:h-[200px] lg:w-full">
          <img :src="job.image" :alt="job.title" class="h-full w-full object-contain" />
        </div>

        <!-- Tags - Below image on desktop -->
        <div v-if="job.tags && job.tags.length > 0" class="flex flex-wrap gap-2 pt-4">
          <span
            v-for="(tag, index) in job.tags"
            :key="index"
            class="w-fit rounded bg-gray-100 px-3 py-1 text-xs font-medium text-gray-700"
          >
            {{ tag }}
          </span>
        </div>
      </div>

      <!-- Right Side: All Content -->
      <div class="relative flex flex-1 flex-col">
        <!-- Posted Time - Desktop: Top Right, sejajar dengan company name -->
        <div class="absolute top-6 right-6 z-10 hidden items-center gap-1 text-sm text-gray-500 lg:flex">
          <IconClock class="h-4 w-4" />
          <span>{{ job.postedDate }}</span>
        </div>

        <!-- Job Card Content -->
        <div class="p-6">
          <!-- Posted Time - Mobile: Above Company Name -->
          <div class="mb-3 flex items-center gap-1 text-sm text-gray-500 lg:hidden">
            <IconClock class="h-4 w-4" />
            <span>{{ job.postedDate }}</span>
          </div>

          <!-- Company Name -->
          <NuxtLink
            v-if="job.companyId"
            :to="`/company/${job.companyId}`"
            class="text-primary-500 hover:text-primary-600 mb-2 text-sm font-semibold hover:underline lg:text-[18px]"
            @click.stop
          >
            {{ job.company }}
          </NuxtLink>
          <div v-else class="text-primary-500 mb-2 text-sm font-semibold lg:text-[18px]">{{ job.company }}</div>

          <!-- Job Title -->
          <h3 class="mb-3 text-2xl font-bold text-gray-900">{{ job.title }}</h3>

          <!-- Job Description Snippet -->
          <p v-if="job.description" class="mb-4 line-clamp-2 text-sm text-gray-600">
            {{ job.description }}
          </p>
        </div>

        <!-- Accordion Sections -->
        <div class="flex flex-1 flex-col gap-4 px-6">
          <!-- Salary Range Accordion -->
          <div v-if="job.salaryRange" class="border-line-200 rounded-xl border" @click.stop>
            <button
              class="flex w-full items-center justify-between px-6 py-4 text-left transition-colors hover:bg-gray-50"
              @click="toggleSalary"
            >
              <div class="flex flex-col items-start">
                <p class="text-sm font-semibold text-gray-700">
                  {{ $t('job_portal.filter_panel.salary_range') }}
                  <span class="text-primary-500 mt-1 ml-2 text-sm font-semibold">{{ job.salaryRange.range }}</span>
                </p>
              </div>
              <IconChevronDown
                class="h-5 w-5 text-gray-600 transition-transform duration-300"
                :class="{ 'rotate-180': isSalaryExpanded }"
              />
            </button>
            <Transition
              enter-active-class="transition-[max-height] duration-300 ease-in-out"
              leave-active-class="transition-[max-height] duration-300 ease-in-out"
              enter-from-class="max-h-0"
              enter-to-class="max-h-[500px]"
              leave-from-class="max-h-[500px]"
              leave-to-class="max-h-0"
            >
              <div v-if="isSalaryExpanded" class="overflow-hidden bg-white">
                <div class="px-6 py-4">
                  <p class="text-sm leading-relaxed text-gray-600">{{ job.salaryRange.description }}</p>
                </div>
              </div>
            </Transition>
          </div>

          <!-- Talent We Are Looking Accordion -->
          <div v-if="job.talentWeAreLooking" class="border-line-200 rounded-xl border" @click.stop>
            <button
              class="flex w-full items-center justify-between px-6 py-4 text-left transition-colors hover:bg-gray-50"
              @click="toggleTalent"
            >
              <span class="text-sm font-semibold text-gray-700">{{
                job.talentWeAreLooking.title || $t('job_portal.detail.sections.talent')
              }}</span>
              <IconChevronDown
                class="h-5 w-5 text-gray-600 transition-transform duration-300"
                :class="{ 'rotate-180': isTalentExpanded }"
              />
            </button>
            <Transition
              enter-active-class="transition-[max-height] duration-300 ease-in-out"
              leave-active-class="transition-[max-height] duration-300 ease-in-out"
              enter-from-class="max-h-0"
              enter-to-class="max-h-[500px]"
              leave-from-class="max-h-[500px]"
              leave-to-class="max-h-0"
            >
              <div v-if="isTalentExpanded" class="overflow-hidden bg-white">
                <div class="px-6 py-4">
                  <p class="text-sm leading-relaxed text-gray-600">{{ job.talentWeAreLooking.description }}</p>
                </div>
              </div>
            </Transition>
          </div>

          <!-- Benefits Accordion -->
          <div v-if="job.benefits" class="border-line-200 rounded-xl border" @click.stop>
            <button
              class="flex w-full items-center justify-between px-6 py-4 text-left transition-colors hover:bg-gray-50"
              @click="toggleBenefits"
            >
              <span class="text-sm font-semibold text-gray-700">{{
                job.benefits.title || $t('job_portal.detail.condition_fields.benefits')
              }}</span>
              <IconChevronDown
                class="h-5 w-5 text-gray-600 transition-transform duration-300"
                :class="{ 'rotate-180': isBenefitsExpanded }"
              />
            </button>
            <Transition
              enter-active-class="transition-[max-height] duration-300 ease-in-out"
              leave-active-class="transition-[max-height] duration-300 ease-in-out"
              enter-from-class="max-h-0"
              enter-to-class="max-h-[500px]"
              leave-from-class="max-h-[500px]"
              leave-to-class="max-h-0"
            >
              <div v-if="isBenefitsExpanded" class="overflow-hidden bg-white">
                <div class="px-6 py-4">
                  <p class="text-sm leading-relaxed text-gray-600">{{ job.benefits.description }}</p>
                </div>
              </div>
            </Transition>
          </div>
        </div>

        <!-- Action Buttons - Bottom Right on desktop -->
        <div class="flex items-center justify-end gap-4 px-6 pt-4 pb-6 lg:justify-end" @click.stop>
          <!-- Share and Bookmark icons -->
          <div class="flex items-center gap-4">
            <button
              class="text-primary-500 hover:text-primary-600 flex items-center justify-center transition-colors"
              aria-label="Share job"
              @click="handleShare"
            >
              <IconShare class="h-5 w-5" />
            </button>
            <button
              class="flex items-center justify-center text-gray-500 transition-colors hover:text-gray-700"
              :class="{ 'text-primary-500': isBookmarked }"
              aria-label="Bookmark job"
              @click="toggleBookmark"
            >
              <IconBookmark
                class="h-5 w-5"
                :class="{ 'fill-current': isBookmarked }"
                :stroke-color="isBookmarked ? 'var(--p-primary-500)' : 'currentColor'"
              />
            </button>
          </div>
          <!-- Apply Now button -->
          <PButton
            v-if="!isAuthenticated || can('job_application_add')"
            :label="$t('job_portal.detail.apply_now')"
            class="flex-1 rounded-xl px-8 py-3 text-white lg:flex-none"
            style="background-color: var(--p-primary-500); border: none"
            @click="handleApplyNow"
          />
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped></style>
