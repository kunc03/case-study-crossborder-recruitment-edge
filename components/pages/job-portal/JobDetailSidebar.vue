<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue';
import { storeToRefs } from 'pinia';
import IconBookmark from '@/components/icon/Bookmark.vue';
import { PAGE } from '~/types/auth';
import { useAuthStore } from '~/stores/auth';
import { useJobStore } from '~/stores/job';
import { usePermission } from '~/composables/usePermission';

interface Job {
  id?: string | string[] | number;
  title: string;
}

interface TocItem {
  id: string;
  label: string;
}

const props = defineProps<{
  job?: Job;
}>();

const authStore = useAuthStore();
const jobStore = useJobStore();
const { isAuthenticated, user } = storeToRefs(authStore);
const { can } = usePermission();

const { t } = useI18n();

const tocItems = computed<TocItem[]>(() => [
  { id: 'job-overview', label: t('job_portal.detail.sections.overview') },
  { id: 'job-description', label: t('job_portal.detail.sections.description') },
  { id: 'talent-we-are-looking-for', label: t('job_portal.detail.sections.talent') },
  { id: 'working-condition', label: t('job_portal.detail.sections.working_condition') },
  { id: 'image-gallery', label: t('job_portal.detail.sections.gallery') },
  { id: 'company-video', label: t('job_portal.detail.sections.video') },
  { id: 'office-information', label: t('job_portal.detail.sections.office_info') },
]);

const activeSection = ref<string>('job-overview');

const isBookmarked = computed(() => {
  const jobId = props.job?.id?.toString();
  return jobId ? jobStore.isJobArchived(jobId) : false;
});

const toggleBookmark = async () => {
  if (!isAuthenticated.value) {
    authStore.showModal(PAGE.LOGIN);
    return;
  }

  const jobId = props.job?.id?.toString();
  const userId = user.value?.id as string;
  if (jobId && userId) {
    await jobStore.toggleArchiveJob(jobId, userId);
  }
};

const emit = defineEmits(['apply']);

const applyNow = () => {
  emit('apply');
};

const scrollToSection = (sectionId: string) => {
  const element = document.getElementById(sectionId);
  if (element) {
    const offset = 100; // Offset untuk header
    const elementPosition = element.getBoundingClientRect().top + window.pageYOffset;
    const offsetPosition = elementPosition - offset;

    window.scrollTo({
      top: offsetPosition,
      behavior: 'smooth',
    });
  }
};

// Detect active section on scroll
const handleScroll = () => {
  const sections = tocItems.value.map((item) => document.getElementById(item.id)).filter(Boolean);
  const scrollPosition = window.scrollY + 150;

  for (let i = sections.length - 1; i >= 0; i--) {
    const section = sections[i];
    if (section && section.offsetTop <= scrollPosition) {
      activeSection.value = section.id;
      break;
    }
  }
};

onMounted(() => {
  window.addEventListener('scroll', handleScroll);
  handleScroll(); // Initial check
});

onUnmounted(() => {
  window.removeEventListener('scroll', handleScroll);
});
</script>

<template>
  <div class="sticky top-24 space-y-6">
    <!-- Table of Contents - Hidden on mobile -->
    <div class="hidden rounded-2xl border border-gray-200 bg-white p-6 lg:block">
      <h3 class="mb-4 border-b border-gray-300 pb-4 text-lg font-bold text-gray-900">
        {{ $t('job_portal.detail.sidebar.toc_title') }}
      </h3>

      <nav class="space-y-2">
        <button
          v-for="item in tocItems"
          :key="item.id"
          :class="[
            'block w-full cursor-pointer border-l-4 py-2 pr-2 pl-4 text-left text-sm transition-all',
            activeSection === item.id
              ? 'border-primary-500 bg-primary-50 text-primary-600 font-semibold'
              : 'border-transparent text-gray-600 hover:border-gray-300 hover:bg-gray-50 hover:text-gray-900',
          ]"
          @click="scrollToSection(item.id)"
        >
          {{ item.label }}
        </button>
      </nav>
    </div>

    <!-- Join Us Card -->
    <div class="hidden rounded-2xl border border-gray-200 bg-white p-6 lg:block">
      <h3 class="text-lg font-bold text-gray-900">{{ $t('job_portal.detail.sidebar.join_us_title') }}</h3>
      <p class="mt-3 text-sm leading-relaxed text-gray-600">
        {{ $t('job_portal.detail.sidebar.join_us_description') }}
      </p>

      <div class="mt-6 flex items-center gap-3">
        <button
          :class="[
            'flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-xl border-2 transition-colors',
            isBookmarked
              ? 'border-primary-500 bg-primary-50 text-primary-500'
              : 'hover:border-primary-500 hover:text-primary-500 border-gray-200 bg-white text-gray-600',
          ]"
          :aria-label="isBookmarked ? 'Remove bookmark' : 'Add bookmark'"
          @click="toggleBookmark"
        >
          <IconBookmark class="h-6 w-6" :class="{ 'fill-current': isBookmarked }" />
        </button>

        <button
          v-if="!isAuthenticated || can('job_application_add')"
          class="bg-primary-600 hover:bg-primary-700 flex-1 rounded-xl px-6 py-3 text-center text-sm font-semibold text-white transition-colors"
          @click="applyNow"
        >
          {{ $t('job_portal.detail.apply_now') }}
        </button>
      </div>
    </div>
  </div>
</template>

<style scoped>
/* Smooth transition for active states */
button {
  transition: all 0.2s ease-in-out;
}
</style>
