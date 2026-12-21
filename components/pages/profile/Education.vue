<script setup lang="ts">
import type { Education } from '~/types/profile';

const profileStore = useProfileStore();
const { showModal, loading, educations } = storeToRefs(profileStore);
const selectedEducation = ref<Education | null>(null);

const formatOrgs = (orgs?: string) => {
  return orgs ? orgs.split(',').map((o) => o.trim()) : [];
};

const formatDate = (date: string | Date | null) => {
  if (!date) return '-';
  const d = new Date(date);
  return d.toLocaleDateString('id-ID', { year: 'numeric', month: 'short' });
};

const hasFetched = ref(false);
onMounted(() => {
  if (!hasFetched.value) {
    hasFetched.value = true;
    profileStore.getAllEducation({ page: 1, pageSize: 1000 });
  }
});

const openModal = (data: Education | null = null) => {
  showModal.value.education = true;
  selectedEducation.value = data;
};
</script>

<template>
  <PCard pt:body:class="p-4 sm:px-7 sm:py-9">
    <template #title>
      <div class="border-line-400 flex items-center justify-between border-b pb-5 font-bold sm:pb-8">
        <p class="text-xl sm:text-2xl">{{ $t('profile.education.title') }}</p>
        <PButton
          :label="$t('profile.education.add_button')"
          class="!hidden h-[7.5vw] w-auto !text-[2vw] sm:!text-[14px] md:!flex md:h-12 md:w-42"
          @click="openModal()"
        >
          <template #icon>
            <IconAdd class="h-[4.167vw] w-[4.167vw] text-white sm:h-5 sm:w-5" />
          </template>
        </PButton>
      </div>
    </template>
    <template #content>
      <div v-if="loading.allEducation" class="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div v-for="n in 2" :key="n" class="border-line-300 rounded-xl border p-4">
          <div class="mb-4 flex items-start justify-between">
            <div>
              <PSkeleton width="6rem" height="1.5rem" class="mb-2 rounded-full" />
              <PSkeleton width="12rem" height="1.75rem" />
            </div>
            <PSkeleton width="4rem" height="2rem" class="rounded-lg" />
          </div>

          <div class="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <PSkeleton width="5rem" height="1rem" class="mb-1" />
              <PSkeleton width="4rem" height="1.25rem" />
            </div>
            <div>
              <PSkeleton width="6rem" height="1rem" class="mb-1" />
              <PSkeleton width="7rem" height="1.25rem" />
            </div>
            <div>
              <PSkeleton width="6rem" height="1rem" class="mb-1" />
              <PSkeleton width="3rem" height="1.25rem" />
            </div>
          </div>

          <div>
            <PSkeleton width="8rem" height="1rem" class="mb-2" />
            <div class="flex flex-wrap gap-2">
              <PSkeleton width="5rem" height="1.5rem" class="rounded-full" />
              <PSkeleton width="6rem" height="1.5rem" class="rounded-full" />
              <PSkeleton width="4rem" height="1.5rem" class="rounded-full" />
            </div>
          </div>
        </div>
      </div>

      <div v-else class="flex flex-col gap-6">
        <div v-if="educations.length > 0" class="mt-5 grid gap-6 md:grid-cols-2">
          <div
            v-for="(edu, index) in educations"
            :key="index"
            class="flex flex-col rounded-xl border border-gray-200 bg-white p-5 shadow-sm"
          >
            <div class="mb-3 flex items-start justify-between">
              <div>
                <span class="bg-primary-100 text-primary-800 rounded-full px-2 py-1 text-sm font-semibold capitalize">
                  {{ $t(`profile.education.modal.types.${edu.type}`) }}
                </span>
                <h4 class="mt-2 font-semibold text-gray-800">
                  {{ edu.school_name && edu.school_name.trim() !== '' ? edu.school_name : '-' }}
                </h4>
              </div>
              <div class="flex-none sm:hidden">
                <PButton outlined class="p-button-44 w-11" @click="openModal(edu)">
                  <template #icon>
                    <IconEdit class="h-5 w-5" />
                  </template>
                </PButton>
              </div>
              <div class="hidden flex-none sm:block">
                <PButton
                  outlined
                  :label="$t('profile.education.edit_button')"
                  class="p-button-44"
                  @click="openModal(edu)"
                >
                  <template #icon>
                    <IconEdit class="h-5 w-5" />
                  </template>
                </PButton>
              </div>
            </div>

            <div
              class="mt-3 grid grid-cols-1 gap-2 text-sm text-neutral-500"
              :class="{
                'sm:grid-cols-4': edu.type === 'university',
                'sm:grid-cols-3': edu.type !== 'university',
              }"
            >
              <div class="space-y-1">
                <p class="font-medium">{{ $t('profile.education.graduation_year') }}</p>
                <p class="font-semibold text-gray-800">{{ edu.graduation_year ?? '-' }}</p>
              </div>
              <div class="space-y-1">
                <p class="font-medium">{{ $t('profile.education.field_of_study') }}</p>
                <p class="font-semibold text-gray-800">
                  {{ edu.field_of_study && edu.field_of_study.trim() !== '' ? edu.field_of_study : '-' }}
                </p>
              </div>
              <div class="space-y-1">
                <p class="font-medium">{{ $t('profile.education.score') }}</p>
                <p class="font-semibold text-gray-800">{{ edu.score ?? '-' }}</p>
              </div>
              <div v-if="edu.type === 'university'" class="space-y-1">
                <p class="font-medium">{{ $t('profile.education.degree') }}</p>
                <p class="font-semibold text-gray-800">{{ edu.degree ?? '-' }}</p>
              </div>
            </div>
            <hr class="my-4 border-gray-200" />
            <div class="mt-4 grid grid-cols-1 gap-6 md:grid-cols-2">
              <!-- Organization Experience -->
              <div>
                <p class="mb-2 text-sm font-medium text-neutral-500">{{ $t('profile.education.org_exp') }}</p>
                <div class="flex flex-col gap-3">
                  <template v-if="edu.organization_experiences && edu.organization_experiences.length > 0">
                    <div
                      v-for="(org, idx) in edu.organization_experiences"
                      :key="idx"
                      class="border-primary-500 border-l-2 pl-3"
                    >
                      <p class="text-sm font-bold text-gray-800">{{ org.name }}</p>
                      <p class="text-xs text-neutral-500">
                        {{ org.position }} • {{ formatDate(org.start_date) }} - {{ formatDate(org.end_date) }}
                      </p>
                      <p v-if="org.description" class="mt-1 text-xs whitespace-pre-line text-gray-700">
                        {{ org.description }}
                      </p>
                    </div>
                  </template>
                  <template v-else-if="formatOrgs(edu.organization).length">
                    <div class="flex flex-wrap gap-2">
                      <span
                        v-for="(org, idx) in formatOrgs(edu.organization)"
                        :key="idx"
                        class="rounded-md bg-gray-100 px-3 py-1 text-sm text-gray-800"
                      >
                        {{ org }}
                      </span>
                    </div>
                  </template>
                  <span v-else class="text-gray-800">-</span>
                </div>
              </div>

              <!-- Achievements -->
              <div v-if="edu.achievements && edu.achievements.length > 0">
                <p class="mb-2 text-sm font-medium text-neutral-500">
                  {{ $t('profile.education.modal.achievement_title') }}
                </p>
                <div class="flex flex-col gap-3">
                  <div v-for="(ach, idx) in edu.achievements" :key="idx" class="border-l-2 border-amber-500 pl-3">
                    <p class="text-sm font-bold text-gray-800">
                      {{ ach.name }}
                      <span v-if="ach.year" class="font-normal text-neutral-500">({{ ach.year }})</span>
                    </p>
                    <p v-if="ach.description" class="mt-1 text-xs whitespace-pre-line text-gray-700">
                      {{ ach.description }}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
        <div v-else class="py-6 text-center text-sm text-neutral-500">
          {{ $t('profile.education.empty') }}
          <span class="text-primary-500 cursor-pointer font-medium" @click="openModal()">{{
            $t('profile.education.add_now')
          }}</span>
        </div>
        <PButton
          v-if="!loading.allEducation"
          :label="$t('profile.education.add_button')"
          class="w-full md:hidden"
          @click="openModal()"
        >
          <template #icon>
            <IconPlus class="h-5 w-5 text-white sm:h-5 sm:w-5" />
          </template>
        </PButton>
      </div>
    </template>
  </PCard>
  <PDialog
    v-model:visible="showModal.education"
    modal
    :header="selectedEducation?.id ? $t('profile.education.modal.edit_title') : $t('profile.education.modal.add_title')"
    class="w-full max-w-[750px]"
    pt:title:class="font-bold sm:text-2xl text-xl"
    pt:mask:class="px-4"
    :closable="!loading.education"
  >
    <PagesProfileFormEducationForm v-model:visible="showModal.education" :data="selectedEducation" />
  </PDialog>
</template>
