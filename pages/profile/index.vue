<script setup lang="ts">
const authStore = useAuthStore();

onMounted(() => {
  authStore.getProfile();
});
</script>

<template>
  <div class="bg-neutral-50">
    <GlobalHeroSection :title="$t('profile.hero_title')" />
    <div class="container mx-auto flex w-full max-w-[1241px] flex-col gap-10 px-4 pt-10 pb-20">
      <GlobalBreadcrumbs />

      <div class="flex flex-col gap-7">
        <PagesProfilePersonalInformation />
        <PagesProfileVisa />
        <PagesProfileEducation />
        <PagesProfileWorkExperience />
        <PagesProfileDangerZone />
      </div>
    </div>
  </div>
</template>
