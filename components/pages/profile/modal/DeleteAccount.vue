<script setup lang="ts">
interface Prop {
  visible: boolean;
  loading: boolean;
  /** Formatted scheduled-deletion date. Non-empty switches the modal to its
   *  success state -- the request succeeded and the user is about to be signed
   *  out, so the confirm buttons must not be reachable any more. */
  scheduledDate?: string;
}
defineProps<Prop>();
defineEmits(['update:visible', 'confirm', 'done']);
</script>

<template>
  <PDialog
    :visible="visible"
    modal
    class="relative w-full max-w-[475px] border-none"
    pt:mask:class="px-10"
    :closable="!loading && !scheduledDate"
    @update:visible="$emit('update:visible')"
  >
    <template #container="{ closeCallback }">
      <!-- SUCCESS — deletion scheduled, sign-out pending -->
      <div v-if="scheduledDate" class="px-8 py-6 sm:px-12">
        <div class="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-amber-50 text-amber-500">
          <svg class="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="2"
              d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
            />
          </svg>
        </div>
        <span class="mb-2 block text-center text-lg font-semibold text-black">
          {{ $t('delete_account.success_title') }}
        </span>
        <span class="block text-center text-sm text-neutral-700">
          {{ $t('delete_account.success_desc', { date: scheduledDate }) }}
        </span>
        <span class="mt-2 block text-center text-xs text-neutral-500">
          {{ $t('delete_account.success_note') }}
        </span>
        <div class="mx-auto mt-6 flex max-w-[294px] justify-center">
          <PButton
            :label="$t('delete_account.back_to_home')"
            class="w-full"
            :loading="loading"
            @click="$emit('done')"
          />
        </div>
      </div>

      <!-- CONFIRM -->
      <div v-else class="px-8 py-6 sm:px-12">
        <div class="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-red-50 text-red-500">
          <svg class="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="2"
              d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
            />
          </svg>
        </div>
        <span class="mb-2 block text-center text-lg font-semibold text-black">
          {{ $t('delete_account.profile.modal_title') }}
        </span>
        <span class="block text-center text-sm text-neutral-700">
          {{ $t('delete_account.profile.modal_desc') }}
        </span>
        <div class="mx-auto mt-6 flex max-w-[294px] justify-center gap-4">
          <PButton
            :label="$t('delete_account.profile.modal_cancel')"
            outlined
            class="basis-1/2"
            :disabled="loading"
            @click="closeCallback"
          />
          <PButton
            :label="$t('delete_account.profile.modal_confirm')"
            severity="danger"
            class="basis-1/2"
            :loading="loading"
            @click="$emit('confirm')"
          />
        </div>
      </div>
    </template>
  </PDialog>
</template>
