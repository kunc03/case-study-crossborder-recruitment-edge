<script setup lang="ts">
interface Prop {
  visible: boolean;
  loading: boolean;
}

defineProps<Prop>();
defineEmits(['update:visible', 'confirm']);
</script>

<template>
  <PDialog
    :visible="visible"
    modal
    class="relative w-full max-w-[475px] border-none"
    pt:mask:class="px-10"
    @update:visible="$emit('update:visible')"
  >
    <template #container="{ closeCallback }">
      <div class="px-12 py-6">
        <img src="/svg/logout-illustration.svg" class="mx-auto mb-2" />
        <span class="mb-2 block text-center text-lg font-semibold text-black">Delete Work Experience</span>
        <span class="block text-center text-sm text-neutral-700"
          >Are you sure you want to delete this work experience??</span
        >
        <div class="mx-auto mt-6 flex max-w-[294px] justify-center gap-4">
          <PButton label="Cancel" outlined class="basis-1/2" :disabled="loading" @click="closeCallback" />
          <PButton label="Delete" severity="danger" class="basis-1/2" :loading="loading" @click="$emit('confirm')" />
        </div>
      </div>
    </template>
  </PDialog>
</template>
