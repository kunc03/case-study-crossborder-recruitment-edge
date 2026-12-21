<script setup lang="ts">
import { format } from 'date-fns';
import type { WorkExperience } from '~/types/profile';

interface Props {
  data: WorkExperience | null | undefined;
}
const props = defineProps<Props>();
const emit = defineEmits(['edit']);

const profileStore = useProfileStore();
const { loading } = storeToRefs(profileStore);

profileStore.getAllWorkExperience({ page: 1, pageSize: 1000 });

const formatDate = (date: string, formatString: string) => {
  return format(new Date(date), formatString);
};
</script>
<template>
  <div v-if="loading.allWorkExperience" class="border-line-300 rounded-xl border p-4">
    <div class="flex justify-between">
      <PSkeleton width="15rem" class="mb-1.5" height="2rem" />

      <PSkeleton width="5rem" class="mb-1.5" />
    </div>
    <PSkeleton width="5rem" class="mb-4" />
    <PSkeleton width="100%" class="mb-1.5" />
    <PSkeleton width="100%" class="mb-1.5" />
    <PSkeleton width="100%" class="mb-1.5" />
  </div>
  <div v-else class="border-line-300 rounded-xl border p-4">
    <div class="flex w-full justify-between gap-4">
      <div class="mb-3 flex w-full flex-col justify-between gap-1.5 sm:flex-row sm:gap-4">
        <div class="order-2 truncate sm:order-1">
          <span class="mb-1.5 block truncate text-lg font-semibold sm:text-2xl">{{ props.data?.position }}</span>
          <span class="block truncate text-sm font-medium text-neutral-500">{{ props.data?.company_name }} </span>
        </div>
        <div class="order-1 flex-none sm:order-2">
          <div class="flex items-center gap-1">
            <IconCalendar class="h-5 w-5 text-neutral-600" />
            <span class="text-xs font-medium text-neutral-600"
              >{{ props.data?.start_date ? formatDate(props.data?.start_date, 'MMM yyyy') : '' }} -
              {{ props.data?.end_date ? formatDate(props.data?.end_date, 'MMM yyyy') : '' }}</span
            >
          </div>
        </div>
      </div>
      <div class="flex-none sm:hidden">
        <PButton outlined class="p-button-44 w-11" @click="emit('edit', props.data)">
          <template #icon>
            <IconEdit class="h-5 w-5" />
          </template>
        </PButton>
      </div>
    </div>
    <div class="mb-3">
      <p class="text-sm">
        {{ props.data?.description }}
      </p>
    </div>
    <div class="border-t-line-100 flex justify-between gap-4 border-t pt-3">
      <div class="flex flex-1 flex-wrap items-center gap-3">
        <span
          v-for="(skill, i) in props.data?.skill?.split(',')"
          :key="i"
          class="rounded bg-neutral-100 px-2 py-1.5 text-xs font-medium text-neutral-700"
          >{{ skill }}</span
        >
      </div>
      <div class="hidden flex-none sm:block">
        <PButton
          outlined
          :label="$t('profile.work_experience.edit_button')"
          class="p-button-44"
          @click="emit('edit', props.data)"
        >
          <template #icon>
            <IconEdit class="h-5 w-5" />
          </template>
        </PButton>
      </div>
    </div>
  </div>
</template>
