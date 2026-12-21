<script setup lang="ts">
import { ref, computed, watch, onMounted } from 'vue';
import { format } from 'date-fns';

const supabase = useSupabase();

const props = defineProps<{
  submitting?: boolean;
}>();

const { t } = useI18n();

const emit = defineEmits<{
  submit: [data: { date: Date; time: string }];
}>();

// Schedule Interview state
const selectedDate = ref<Date | null>(null);
const selectedTime = ref<string | null>(null);

// Time slots from database
const timeSlots = ref<string[]>([]);
const isLoadingSlots = ref(false);

// Minimum date is tomorrow (H+1)
const minDate = computed(() => {
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  tomorrow.setHours(0, 0, 0, 0);
  return tomorrow;
});

// Availability state
const disabledDates = ref<Date[]>([]);
const isFetchingAvailability = ref(false);
const isInitialLoading = ref(false);

// Track which months have been fetched to avoid infinite loops if any,
// though re-fetching on navigation is explicitly requested.
const fetchedMonths = new Set<string>();

const fetchAvailabilityForMonth = async (month: number, year: number) => {
  // month is 1-12
  const monthKey = `${year}-${month}`;

  if (isFetchingAvailability.value) return;
  isFetchingAvailability.value = true;

  // Only show overlay for initial load
  if (fetchedMonths.size === 0) {
    isInitialLoading.value = true;
  }

  try {
    const startDate = new Date(year, month - 1, 1);
    const endDate = new Date(year, month, 0);

    const datesToCheck: string[] = [];
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    tomorrow.setHours(0, 0, 0, 0);

    for (let d = new Date(startDate); d <= endDate; d.setDate(d.getDate() + 1)) {
      // Only check future dates
      if (d >= tomorrow) {
        datesToCheck.push(format(d, 'yyyy-MM-dd'));
      }
    }

    // Remove existing disabled dates for this month before re-fetching
    disabledDates.value = disabledDates.value.filter((d) => {
      return d.getMonth() !== month - 1 || d.getFullYear() !== year;
    });

    const newDisabledBatch: Date[] = [];

    // Fetch availability in small batches to be efficient but not overwhelming
    const batchSize = 5;
    for (let i = 0; i < datesToCheck.length; i += batchSize) {
      const batch = datesToCheck.slice(i, i + batchSize);

      await Promise.all(
        batch.map(async (dateStr) => {
          try {
            const { data, error } = await supabase.rpc(
              'get_available_interview_slots' as never,
              {
                target_date: dateStr,
              } as never,
            );

            if (error || !data || (Array.isArray(data) && (data as unknown[]).length === 0)) {
              newDisabledBatch.push(new Date(dateStr));
            }
          } catch (err) {
            console.error(`Error checking slots for ${dateStr}:`, err);
          }
        }),
      );

      // Update disabledDates incrementally
      disabledDates.value = [...disabledDates.value, ...newDisabledBatch];
      newDisabledBatch.length = 0; // Clear batch

      if (i === 0) {
        isInitialLoading.value = false;
      }
    }

    fetchedMonths.add(monthKey);
  } catch (error) {
    console.error('[ApplyJobScheduleInterview] Error fetching availability for month:', error);
  } finally {
    isFetchingAvailability.value = false;
    isInitialLoading.value = false;
  }
};

const onMonthChange = (event: { month: number; year: number }) => {
  fetchAvailabilityForMonth(event.month, event.year);
};

const onYearChange = (event: { month: number; year: number }) => {
  fetchAvailabilityForMonth(event.month, event.year);
};

// Initial fetch for current month
onMounted(() => {
  const now = new Date();
  fetchAvailabilityForMonth(now.getMonth() + 1, now.getFullYear());
});

// Format slot_time "HH:mm:ss" to "HH:mm"
const formatSlotTime = (slotTime: string): string => {
  const [hours, minutes] = slotTime.split(':');
  return `${hours}:${minutes}`;
};

// Fetch available interview slots when date changes
const fetchAvailableSlots = async (date: Date) => {
  isLoadingSlots.value = true;
  timeSlots.value = [];
  selectedTime.value = null;

  try {
    const targetDate = format(date, 'yyyy-MM-dd');

    const { data, error } = await supabase.rpc(
      'get_available_interview_slots' as never,
      {
        target_date: targetDate,
      } as never,
    );

    if (error) {
      console.error('[ApplyJobScheduleInterview] Error fetching slots:', error);
      return;
    }

    if (data && Array.isArray(data)) {
      timeSlots.value = (data as { slot_time: string }[]).map((slot) => formatSlotTime(slot.slot_time));
    }
  } catch (error) {
    console.error('[ApplyJobScheduleInterview] Error fetching slots:', error);
  } finally {
    isLoadingSlots.value = false;
  }
};

// Watch for date changes
watch(selectedDate, (newDate) => {
  if (newDate) {
    fetchAvailableSlots(new Date(newDate));
  } else {
    timeSlots.value = [];
    selectedTime.value = null;
  }
});

// Format selected date for display
const formattedSelectedDate = computed(() => {
  if (!selectedDate.value) return null;
  const date = new Date(selectedDate.value);
  const options: Intl.DateTimeFormatOptions = {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  };
  return date.toLocaleDateString('en-US', options);
});

const handleSubmit = () => {
  if (!selectedDate.value || !selectedTime.value) {
    return;
  }
  emit('submit', { date: selectedDate.value, time: selectedTime.value });
};
</script>

<template>
  <div class="overflow-x-hidden pb-8">
    <div class="flex flex-col gap-6 lg:flex-row">
      <!-- Left: Calendar and Time Selection -->
      <div class="flex-1 rounded-2xl bg-white p-8 shadow-sm">
        <!-- Title -->
        <h3 class="mb-6 text-xl font-semibold text-gray-900">{{ t('apply_job.schedule_interview.title') }}</h3>

        <div class="flex flex-col gap-8 lg:flex-row">
          <!-- Calendar Section -->
          <div class="relative flex-1">
            <!-- Loading overlay for initial availability check (briefly while first batch loads) -->
            <div
              v-if="isInitialLoading"
              class="absolute inset-0 z-10 flex items-center justify-center bg-white/50 backdrop-blur-[1px]"
            >
              <PProgressSpinner style="width: 40px; height: 40px" stroke-width="4" />
            </div>

            <PDatePicker
              v-model="selectedDate"
              inline
              :min-date="minDate"
              :disabled-dates="disabledDates"
              date-format="dd/mm/yy"
              class="w-full"
              @month-change="onMonthChange"
              @year-change="onYearChange"
            />
          </div>

          <!-- Time Slots Section -->
          <div class="w-full lg:w-48">
            <p class="mb-4 text-sm font-medium text-gray-700">{{ t('apply_job.schedule_interview.pick_time') }}</p>

            <!-- No date selected -->
            <div v-if="!selectedDate" class="flex items-center justify-center py-8">
              <p class="text-center text-sm text-gray-400">{{ t('apply_job.schedule_interview.select_date_first') }}</p>
            </div>

            <!-- Loading state -->
            <div v-else-if="isLoadingSlots" class="flex items-center justify-center py-8">
              <PProgressSpinner style="width: 30px; height: 30px" stroke-width="4" />
            </div>

            <!-- No slots available -->
            <div v-else-if="timeSlots.length === 0" class="flex items-center justify-center py-8">
              <p class="text-center text-sm text-gray-400">{{ t('apply_job.schedule_interview.no_slots') }}</p>
            </div>

            <!-- Time slots list -->
            <div
              v-else
              class="custom-scrollbar flex flex-row gap-2 overflow-x-auto py-1 pr-2 pb-3 pl-1 lg:max-h-[400px] lg:flex-col lg:overflow-y-auto lg:pb-1"
            >
              <button
                v-for="time in timeSlots"
                :key="time"
                type="button"
                class="w-auto min-w-[100px] flex-shrink-0 rounded-full border px-4 py-3 text-sm font-medium whitespace-nowrap transition-all duration-200 lg:w-full"
                :class="
                  selectedTime === time
                    ? 'border-primary-600 bg-primary-50 text-primary-700 ring-primary-600 ring-1'
                    : 'hover:border-primary-300 border-gray-200 bg-white text-gray-700 hover:bg-gray-50'
                "
                @click="selectedTime = time"
              >
                {{ time }}
              </button>
            </div>
          </div>
        </div>
      </div>

      <!-- Right: Summary Panel -->
      <div class="w-full lg:w-80">
        <div class="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
          <!-- Title -->
          <h4 class="mb-6 text-xl font-semibold text-gray-900">{{ t('apply_job.schedule_interview.info_title') }}</h4>

          <!-- Date Info -->
          <div class="mb-4 flex items-start gap-3 rounded-xl bg-gray-50 p-4">
            <div
              class="bg-primary-50 text-primary-600 flex h-10 w-10 shrink-0 items-center justify-center rounded-full"
            >
              <svg class="h-5 w-5" fill="currentColor" viewBox="0 0 24 24">
                <path
                  d="M19 4h-1V2h-2v2H8V2H6v2H5c-1.11 0-1.99.9-1.99 2L3 20c0 1.1.89 2 2 2h14c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 16H5V9h14v11zM9 11H7v2h2v-2zm4 0h-2v2h2v-2zm4 0h-2v2h2v-2zm-8 4H7v2h2v-2zm4 0h-2v2h2v-2zm4 0h-2v2h2v-2z"
                />
              </svg>
            </div>
            <div>
              <p class="font-semibold text-gray-900">
                {{ formattedSelectedDate || t('apply_job.schedule_interview.select_date') }}
              </p>
              <p class="text-xs text-gray-500">{{ t('apply_job.schedule_interview.date') }}</p>
            </div>
          </div>

          <!-- Time Info -->
          <div class="mb-8 flex items-start gap-3 rounded-xl bg-gray-50 p-4">
            <div
              class="bg-primary-50 text-primary-600 flex h-10 w-10 shrink-0 items-center justify-center rounded-full"
            >
              <svg class="h-5 w-5" fill="currentColor" viewBox="0 0 24 24">
                <path
                  d="M11.99 2C6.47 2 2 6.48 2 12s4.47 10 9.99 10C17.52 22 22 17.52 22 12S17.52 2 11.99 2zM12 20c-4.42 0-8-3.58-8-8s3.58-8 8-8 8 3.58 8 8-3.58 8-8 8zm.5-13H11v6l5.25 3.15.75-1.23-4.5-2.67V7z"
                />
              </svg>
            </div>
            <div>
              <p class="font-semibold text-gray-900">
                {{ selectedTime || t('apply_job.schedule_interview.select_time') }}
              </p>
              <p class="text-xs text-gray-500">{{ t('apply_job.schedule_interview.time') }}</p>
            </div>
          </div>

          <!-- Submit Button -->
          <div class="flex justify-end">
            <button
              type="button"
              class="flex w-full items-center justify-center gap-2 rounded-xl px-8 py-3.5 text-sm font-semibold transition-all duration-300 active:scale-[0.98]"
              :class="
                selectedDate && selectedTime && !submitting
                  ? 'bg-primary-600 hover:bg-primary-700 shadow-primary-500/20 cursor-pointer text-white shadow-md'
                  : 'cursor-not-allowed bg-gray-200 text-gray-400'
              "
              :disabled="!selectedDate || !selectedTime || submitting"
              @click="handleSubmit"
            >
              <div
                v-if="submitting"
                class="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white"
              ></div>
              {{ submitting ? t('apply_job.schedule_interview.submitting') : t('apply_job.schedule_interview.submit') }}
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.custom-scrollbar::-webkit-scrollbar {
  width: 6px;
}

.custom-scrollbar::-webkit-scrollbar-track {
  background: transparent;
}

.custom-scrollbar::-webkit-scrollbar-thumb {
  background: #e2e8f0;
  border-radius: 10px;
}

.custom-scrollbar::-webkit-scrollbar-thumb:hover {
  background: #cbd5e1;
}

/* Hide today's mark */
:deep(.p-datepicker-today > .p-datepicker-day) {
  background: transparent !important;
  color: inherit !important;
  border: none !important;
  box-shadow: none !important;
}

/* Ensure disabled dates look faded */
:deep(.p-datepicker-day:disabled),
:deep(.p-datepicker-day.p-disabled),
:deep(.p-disabled) {
  opacity: 0.15 !important;
  cursor: not-allowed !important;
  pointer-events: none;
}

/* Ensure today's date if it's disabled still looks faded */
:deep(.p-datepicker-today.p-disabled > .p-datepicker-day) {
  color: inherit !important;
  opacity: 0.15 !important;
}

/* Optional: if you want the today date to still be black but without highlight */
:deep(.p-datepicker-today > .p-datepicker-day:not(.p-datepicker-day-selected):not(.p-disabled)) {
  color: #1f2937 !important; /* Gray-900 */
}
</style>
