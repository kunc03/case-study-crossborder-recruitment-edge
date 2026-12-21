<script setup lang="ts">
import { computed } from 'vue';
import { storeToRefs } from 'pinia';
import IconBookmark from '@/components/icon/Bookmark.vue';
import IconShare from '@/components/icon/Share.vue';
import { useAuthStore } from '~/stores/auth';
import { useJobStore } from '~/stores/job';

interface ArchiveJob {
  id: string;
  image: string;
  company: string;
  companyId?: string;
  title: string;
  description: string;
  salary: string;
  location: string;
}

const props = defineProps<{
  job: ArchiveJob;
}>();

const emit = defineEmits<{
  unarchive: [jobId: string];
}>();

const authStore = useAuthStore();
const jobStore = useJobStore();
const { user } = storeToRefs(authStore);

const { t } = useI18n();

const toggleBookmark = async () => {
  const userId = user.value?.id as string;
  if (userId) {
    await jobStore.toggleArchiveJob(props.job.id, userId);
    emit('unarchive', props.job.id);
  }
};

const shareJob = () => {
  if (navigator.share) {
    navigator.share({
      title: props.job.title,
      text: t('archive_jobs.card.share_text', { title: props.job.title, company: props.job.company }),
      url: `${window.location.origin}/job/${props.job.id}`,
    });
  } else {
    navigator.clipboard.writeText(`${window.location.origin}/job/${props.job.id}`);
  }
};

const viewJobDetail = () => {
  navigateTo(`/job/${props.job.id}`);
};
</script>

<template>
  <div class="flex flex-col gap-4 rounded-lg border border-gray-300 bg-white p-4 md:flex-row md:gap-6 md:p-6">
    <!-- Job Image -->
    <div
      class="h-48 w-full flex-shrink-0 cursor-pointer overflow-hidden rounded-lg md:h-40 md:w-48"
      @click="viewJobDetail"
    >
      <img :src="job.image" :alt="job.company" class="h-full w-full object-cover" />
    </div>

    <!-- Job Content -->
    <div class="flex flex-1 flex-col justify-between">
      <div>
        <!-- Company Name -->
        <NuxtLink
          v-if="job.companyId"
          :to="`/company/${job.companyId}`"
          class="text-primary-500 hover:text-primary-600 mb-2 text-base font-semibold hover:underline md:text-lg"
          @click.stop
        >
          {{ job.company }}
        </NuxtLink>
        <h3 v-else class="text-primary-500 mb-2 text-base font-semibold md:text-lg">
          {{ job.company }}
        </h3>

        <!-- Job Title -->
        <h4
          class="hover:text-primary-600 mb-3 cursor-pointer text-xl font-bold text-neutral-800 md:text-2xl"
          @click="viewJobDetail"
        >
          {{ job.title }}
        </h4>

        <!-- Description -->
        <p class="mb-4 line-clamp-2 text-sm text-neutral-600 md:text-base">
          {{ job.description }}
        </p>

        <!-- Details -->
        <div class="flex flex-col justify-between md:flex-row md:border-t md:border-gray-200 md:pt-4">
          <div class="mb-4 flex flex-wrap gap-4 md:gap-6">
            <div>
              <p class="text-primary-500 mb-1 text-xs md:text-[16px]">{{ t('archive_jobs.card.salary') }}</p>
              <p class="text-sm font-bold text-black md:text-base">{{ job.salary }}</p>
            </div>
            <div>
              <p class="text-primary-500 mb-1 text-xs md:text-[16px]">{{ t('archive_jobs.card.location') }}</p>
              <p class="text-sm font-bold text-black md:text-base">{{ job.location }}</p>
            </div>
          </div>

          <div class="flex items-center justify-between gap-4">
            <div class="flex items-center gap-4">
              <button
                class="hover:text-primary-500 flex items-center justify-center rounded p-2 text-neutral-400 transition-colors"
                aria-label="Share job"
                @click="shareJob"
              >
                <IconShare class="h-5 w-5 text-black" />
              </button>
              <!-- Filled Bookmark -->
              <button
                class="text-primary-500 flex items-center justify-center rounded p-2 transition-colors"
                aria-label="Remove bookmark"
                @click="toggleBookmark"
              >
                <IconBookmark class="h-5 w-5 fill-current" />
              </button>
            </div>
            <PButton
              :label="t('archive_jobs.card.apply_now')"
              severity="primary"
              class="px-6 py-2 text-sm md:px-8 md:text-base"
              @click="viewJobDetail"
            />
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.line-clamp-2 {
  display: -webkit-box;
  -webkit-line-clamp: 2;
  line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
</style>
