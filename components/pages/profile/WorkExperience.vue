<script setup lang="ts">
import type { WorkExperience } from '~/types/profile';

const profileStore = useProfileStore();
const { loading, showModal, workExperiences } = storeToRefs(profileStore);

const hasFetched = ref(false);
onMounted(() => {
  if (!hasFetched.value) {
    hasFetched.value = true;
    profileStore.getAllWorkExperience({ page: 1, pageSize: 1000 });
  }
});

const selectedWorkExperience = ref();

const openModal = (data: WorkExperience | null = null) => {
  showModal.value.workExperience = true;
  selectedWorkExperience.value = data;
};
</script>

<template>
  <PCard pt:body:class="p-4 sm:px-7 sm:py-9" pt:content:class="py-6">
    <template #title>
      <div class="border-line-400 flex items-center justify-between border-b pb-5 font-bold sm:pb-8">
        <p class="text-xl sm:text-2xl">{{ $t('profile.work_experience.title') }}</p>
        <PButton
          v-if="!loading.allWorkExperience"
          :label="$t('profile.work_experience.add_button')"
          class="!hidden w-auto md:!flex"
          @click="openModal()"
        >
          <template #icon>
            <IconPlus class="h-5 w-5 text-white sm:h-5 sm:w-5" />
          </template>
        </PButton>
      </div>
    </template>
    <template #content>
      <div class="flex flex-col gap-6">
        <PagesProfileWorkExperienceItem
          v-for="(item, index) in loading.allWorkExperience ? [null, null, null] : workExperiences"
          :key="index"
          :data="item"
          @edit="openModal"
        />
        <div
          v-if="workExperiences.length === 0 && !loading.allWorkExperience"
          class="mb-2 text-center text-sm text-neutral-500"
        >
          {{ $t('profile.work_experience.empty') }}
          <span class="text-primary-500 cursor-pointer font-medium" @click="openModal()">{{
            $t('profile.work_experience.add_now')
          }}</span>
        </div>
        <PButton
          v-if="!loading.allWorkExperience"
          :label="$t('profile.work_experience.title')"
          class="w-full sm:hidden"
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
    v-model:visible="showModal.workExperience"
    modal
    :header="
      selectedWorkExperience?.id
        ? $t('profile.work_experience.modal.edit_title')
        : $t('profile.work_experience.modal.add_title')
    "
    class="w-full max-w-[750px]"
    pt:title:class="font-bold sm:text-2xl text-xl"
    pt:mask:class="px-4"
    :closable="!loading.workExperience"
  >
    <PagesProfileFormWorkExperience v-model:visible="showModal.workExperience" :data="selectedWorkExperience" />
  </PDialog>
</template>
