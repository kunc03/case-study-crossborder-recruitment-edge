<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import { JobApplicationService } from '~/services/jobApplication';
import { useAuthStore } from '~/stores/auth';
import { storeToRefs } from 'pinia';

interface Props {
  applicationId: string;
}

const props = defineProps<Props>();
const { t } = useI18n();

const authStore = useAuthStore();
const { user } = storeToRefs(authStore);

const reservation = ref<{ date: string; start_time: string; room_name: string | null } | null>(null);
const isLoading = ref(true);

const fetchReservation = async () => {
  if (!props.applicationId) return;
  isLoading.value = true;
  try {
    const service = new JobApplicationService();
    reservation.value = await service.getInterviewReservation(props.applicationId);
  } catch (error) {
    console.error('[ApplyJobInterviewConfirmation] Error fetching reservation:', error);
  } finally {
    isLoading.value = false;
  }
};

onMounted(() => {
  fetchReservation();
});

// Format date for display
const formattedDate = computed(() => {
  if (isLoading.value) return t('apply_job.interview_confirmation.loading');
  if (!reservation.value?.date) return t('apply_job.interview_confirmation.date_not_scheduled');
  const date = new Date(reservation.value.date);
  const options: Intl.DateTimeFormatOptions = {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  };
  return date.toLocaleDateString('en-US', options);
});

// Format time for display
const formattedTime = computed(() => {
  if (isLoading.value) return t('apply_job.interview_confirmation.loading');
  if (!reservation.value?.start_time) return t('apply_job.interview_confirmation.time_not_scheduled');
  const [hours, minutes] = reservation.value.start_time.split(':');
  return `${hours}:${minutes}`;
});

const handleJoinMeeting = () => {
  if (reservation.value?.room_name) {
    // Redirect to Jitsi Meet URL with display name from profile
    const displayName = user.value?.full_name || 'User';
    const jitsiUrl = `https://meet.kakehashi-bridge.example/${reservation.value.room_name}#userInfo.displayName="${encodeURIComponent(displayName)}"`;
    window.open(jitsiUrl, '_blank');
  }
};
</script>

<template>
  <div class="pb-8">
    <div class="rounded-2xl border border-gray-100 bg-white p-8 shadow-sm">
      <div class="flex flex-col">
        <!-- Interview Image -->
        <img src="/images/Interview.svg" alt="Interview" class="mb-6 h-48 w-auto object-contain" />

        <!-- Title -->
        <h3 class="mb-4 border-b border-gray-200 pb-4 text-xl font-semibold text-gray-900">
          {{ t('apply_job.interview_confirmation.title') }}
        </h3>

        <!-- Schedule Details -->
        <div class="mb-8 w-full space-y-4">
          <!-- Date -->
          <div class="flex items-center gap-4 rounded-xl bg-gray-50 p-4">
            <div class="bg-primary-100 flex h-10 w-10 items-center justify-center rounded-full">
              <svg class="text-primary-600 h-5 w-5" fill="currentColor" viewBox="0 0 24 24">
                <path
                  d="M19 4h-1V2h-2v2H8V2H6v2H5c-1.11 0-1.99.9-1.99 2L3 20c0 1.1.89 2 2 2h14c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 16H5V9h14v11zM9 11H7v2h2v-2zm4 0h-2v2h2v-2zm4 0h-2v2h2v-2zm-8 4H7v2h2v-2zm4 0h-2v2h2v-2zm4 0h-2v2h2v-2z"
                />
              </svg>
            </div>
            <div class="text-left">
              <p class="text-sm text-gray-500">{{ t('apply_job.interview_confirmation.date') }}</p>
              <p class="font-semibold text-gray-900">{{ formattedDate }}</p>
            </div>
          </div>

          <!-- Time -->
          <div class="flex items-center gap-4 rounded-xl bg-gray-50 p-4">
            <div class="bg-primary-100 flex h-10 w-10 items-center justify-center rounded-full">
              <svg class="text-primary-600 h-5 w-5" fill="currentColor" viewBox="0 0 24 24">
                <path
                  d="M11.99 2C6.47 2 2 6.48 2 12s4.47 10 9.99 10C17.52 22 22 17.52 22 12S17.52 2 11.99 2zM12 20c-4.42 0-8-3.58-8-8s3.58-8 8-8 8 3.58 8 8-3.58 8-8 8zm.5-13H11v6l5.25 3.15.75-1.23-4.5-2.67V7z"
                />
              </svg>
            </div>
            <div class="text-left">
              <p class="text-sm text-gray-500">{{ t('apply_job.interview_confirmation.time') }}</p>
              <p class="font-semibold text-gray-900">{{ formattedTime }}</p>
            </div>
          </div>
        </div>

        <!-- Join Meeting Button -->
        <button
          v-if="reservation?.room_name"
          class="flex w-full items-center justify-center gap-3 rounded-xl bg-blue-600 py-4 text-lg font-semibold text-white transition-all hover:bg-blue-700 active:scale-[0.98]"
          @click="handleJoinMeeting"
        >
          <svg class="h-6 w-6" fill="currentColor" viewBox="0 0 24 24">
            <path
              d="M17 10.5V7c0-.55-.45-1-1-1H4c-.55 0-1 .45-1 1v10c0 .55.45 1 1 1h12c.55 0 1-.45 1-1v-3.5l4 4v-11l-4 4z"
            />
          </svg>
          {{ t('apply_job.interview_confirmation.join_now') }}
        </button>
        <div
          v-else-if="!isLoading"
          class="rounded-xl border border-amber-200 bg-amber-50 p-6 text-center text-amber-800"
        >
          <p class="font-medium">{{ t('apply_job.interview_confirmation.schedule_created') }}</p>
          <p class="text-sm opacity-80">{{ t('apply_job.interview_confirmation.meeting_not_available') }}</p>
        </div>
      </div>
    </div>
  </div>
</template>
