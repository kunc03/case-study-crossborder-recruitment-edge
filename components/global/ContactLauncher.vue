<script setup lang="ts">
/**
 * Single floating "contact" button (speed dial).
 * Tapping it reveals the contact actions: live chat, WhatsApp and email.
 */
const props = defineProps<{
  hasChat?: boolean;
}>();

const WHATSAPP_NUMBER = '6282298884479';

const authStore = useAuthStore();
const { can } = usePermission();
const route = useRoute();
const { chatOpen, chatUnread, chatToggleRequest, emailModalOpen } = useFloatingButtons();

const isMenuOpen = ref(false);
const rootEl = ref<HTMLElement | null>(null);

const showChat = computed(() => !!props.hasChat && (!authStore.isAuthenticated || can('message_add')));
const isActive = computed(() => isMenuOpen.value || chatOpen.value);
const showBadge = computed(() => showChat.value && chatUnread.value > 0 && !isActive.value);

type ActionKey = 'chat' | 'whatsapp' | 'email';
const actions = computed<{ key: ActionKey; color: string }[]>(() => [
  ...(showChat.value ? [{ key: 'chat' as const, color: 'bg-[#00bfcb]' }] : []),
  { key: 'whatsapp', color: 'bg-[#25D366]' },
  { key: 'email', color: 'bg-[#003433]' },
]);

const toggle = () => {
  if (chatOpen.value) {
    chatOpen.value = false;
    return;
  }
  isMenuOpen.value = !isMenuOpen.value;
};

const runAction = (key: ActionKey) => {
  isMenuOpen.value = false;
  if (key === 'chat') chatToggleRequest.value++;
  else if (key === 'whatsapp') window.open(`https://wa.me/${WHATSAPP_NUMBER}`, '_blank', 'noopener');
  else emailModalOpen.value = true;
};

// Close on outside click, Escape and route change
const onPointerDown = (e: PointerEvent) => {
  if (isMenuOpen.value && rootEl.value && !rootEl.value.contains(e.target as Node)) isMenuOpen.value = false;
};
const onKeydown = (e: KeyboardEvent) => {
  if (e.key === 'Escape' && isMenuOpen.value) isMenuOpen.value = false;
};
onMounted(() => {
  document.addEventListener('pointerdown', onPointerDown);
  document.addEventListener('keydown', onKeydown);
});
onBeforeUnmount(() => {
  document.removeEventListener('pointerdown', onPointerDown);
  document.removeEventListener('keydown', onKeydown);
});
watch(
  () => route.fullPath,
  () => (isMenuOpen.value = false),
);
</script>

<template>
  <div>
    <div
      ref="rootEl"
      class="floating-btn fixed right-4 bottom-4 z-40 flex flex-col items-end gap-3 sm:right-6 sm:bottom-6"
    >
      <!-- Actions -->
      <ul
        id="contact-launcher-menu"
        class="flex flex-col items-end gap-3"
        :aria-hidden="!isMenuOpen"
        :inert="!isMenuOpen || undefined"
      >
        <li
          v-for="(action, i) in actions"
          :key="action.key"
          class="transition duration-200 ease-out motion-reduce:transition-none"
          :class="
            isMenuOpen ? 'translate-y-0 scale-100 opacity-100' : 'pointer-events-none translate-y-3 scale-90 opacity-0'
          "
          :style="{ transitionDelay: isMenuOpen ? `${(actions.length - 1 - i) * 40}ms` : '0ms' }"
        >
          <button
            type="button"
            class="group flex cursor-pointer items-center gap-3 focus-visible:outline-none"
            @click="runAction(action.key)"
          >
            <span
              class="rounded-full bg-white px-3.5 py-1.5 text-[13px] font-semibold whitespace-nowrap text-gray-800 shadow-[0_8px_20px_-8px_rgba(12,43,54,0.45)] ring-1 ring-black/5 group-focus-visible:ring-2 group-focus-visible:ring-[#00bfcb]"
            >
              {{ $t(`fab.${action.key}`) }}
            </span>
            <span
              class="grid h-12 w-12 shrink-0 place-items-center rounded-full text-white shadow-[0_10px_24px_-8px_rgba(12,43,54,0.55)] ring-2 ring-white/80 transition group-hover:scale-105 group-active:scale-95"
              :class="action.color"
            >
              <!-- Chat -->
              <svg
                v-if="action.key === 'chat'"
                viewBox="0 0 24 24"
                class="h-6 w-6"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
                stroke-linecap="round"
                stroke-linejoin="round"
                aria-hidden="true"
              >
                <path
                  d="M21 11.5a8.4 8.4 0 0 1-9 8.4 9 9 0 0 1-3.9-.9L3 20l1.1-4.2A8.1 8.1 0 0 1 3 11.5 8.4 8.4 0 0 1 12 3a8.4 8.4 0 0 1 9 8.5z"
                />
                <path d="M8 11.5h.01M12 11.5h.01M16 11.5h.01" stroke-width="2.6" />
              </svg>
              <!-- WhatsApp -->
              <svg
                v-else-if="action.key === 'whatsapp'"
                viewBox="0 0 24 24"
                class="h-6 w-6"
                fill="currentColor"
                aria-hidden="true"
              >
                <path
                  d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z"
                />
              </svg>
              <!-- Email -->
              <svg
                v-else
                viewBox="0 0 24 24"
                class="h-6 w-6"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
                stroke-linecap="round"
                stroke-linejoin="round"
                aria-hidden="true"
              >
                <rect width="20" height="16" x="2" y="4" rx="2" />
                <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
              </svg>
            </span>
          </button>
        </li>
      </ul>

      <!-- Main button -->
      <button
        type="button"
        class="relative grid h-14 w-14 cursor-pointer place-items-center rounded-full bg-[#0c2b36] text-white shadow-[0_14px_30px_-10px_rgba(12,43,54,0.7)] ring-2 ring-white/80 transition hover:scale-105 focus-visible:ring-[#00bfcb] focus-visible:outline-none active:scale-95"
        :aria-expanded="isActive"
        aria-controls="contact-launcher-menu"
        :aria-label="isActive ? $t('fab.close') : $t('fab.open')"
        :title="isActive ? $t('fab.close') : $t('fab.open')"
        @click="toggle"
      >
        <!-- Chat bubble icon (menu closed) -->
        <svg
          viewBox="0 0 24 24"
          class="absolute h-7 w-7 transition duration-200"
          :class="isActive ? 'scale-50 rotate-90 opacity-0' : 'scale-100 rotate-0 opacity-100'"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
          aria-hidden="true"
        >
          <path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z" />
          <path d="M8 12h.01M12 12h.01M16 12h.01" stroke-width="2.8" />
        </svg>
        <!-- Close icon -->
        <svg
          viewBox="0 0 24 24"
          class="absolute h-6 w-6 transition duration-200"
          :class="isActive ? 'scale-100 rotate-0 opacity-100' : 'scale-50 -rotate-90 opacity-0'"
          fill="none"
          stroke="currentColor"
          stroke-width="2.5"
          stroke-linecap="round"
          aria-hidden="true"
        >
          <path d="M6 6l12 12M18 6 6 18" />
        </svg>

        <!-- Unread chat badge -->
        <span
          v-if="showBadge"
          class="absolute -top-1 -right-1 flex h-6 min-w-6 items-center justify-center rounded-full bg-red-500 px-1.5 text-xs font-bold text-white shadow-lg ring-2 ring-white"
        >
          {{ chatUnread > 99 ? '99+' : chatUnread }}
        </span>
      </button>
    </div>

    <!-- Panels opened by the actions -->
    <GlobalChatWidget v-if="hasChat" />
    <GlobalContactEmailButton />
  </div>
</template>
