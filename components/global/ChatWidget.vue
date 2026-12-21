<script setup lang="ts">
import { ref, onUnmounted, watch, nextTick } from 'vue';
import { MessageService, type Conversation, type Message } from '~/services/message';
import { formatMessageTime } from '~/utils/dateFormatter';
import { useSupabase } from '~/composables/useSupabase';
import { PAGE } from '~/types/auth';
import { usePermission } from '~/composables/usePermission';

const { locale, t } = useI18n();
const authStore = useAuthStore();
const supabase = useSupabase();
const messageService = new MessageService();
const toast = useToast();
const { can } = usePermission();

// Open state & unread count are shared with the floating launcher (GlobalContactLauncher)
const { chatOpen: isOpen, chatUnread: unreadCount, chatToggleRequest } = useFloatingButtons();
const conversation = ref<Conversation | null>(null);
const messages = ref<Message[]>([]);
const newMessageContent = ref('');
const loading = ref(false);
const messageContainer = ref<HTMLElement | null>(null);

let chatChannel: ReturnType<typeof supabase.channel> | null = null;

const toggleWidget = async () => {
  if (!authStore.isAuthenticated) {
    authStore.showModal(PAGE.LOGIN);
    return;
  }

  isOpen.value = !isOpen.value;

  // Mark messages as read when widget is opened
  if (isOpen.value && unreadCount.value > 0) {
    await markMessagesAsRead();
  }

  if (isOpen.value && !conversation.value) {
    await initChat();
  } else if (isOpen.value && conversation.value) {
    // Scroll to bottom when opening existing conversation
    setTimeout(() => {
      scrollToBottom();
    }, 100);
  }
};

const initChat = async () => {
  loading.value = true;
  try {
    const conv = await messageService.getOrCreateConversationWithAdmin();
    if (conv) {
      conversation.value = conv;
      await fetchMessages(conv.id);
      await fetchUnreadCount(conv.id);
      subscribeToMessages(conv.id);

      // Scroll to bottom after messages are loaded
      setTimeout(() => {
        scrollToBottom();
      }, 100);
    }
  } catch (err) {
    console.error('[ChatWidget] Failed to init chat', err);
  } finally {
    loading.value = false;
  }
};

const fetchUnreadCount = async (conversationId: string) => {
  try {
    const count = await messageService.getUnreadMessageCount(conversationId);
    unreadCount.value = count;
  } catch (err) {
    console.error('[ChatWidget] Failed to fetch unread count', err);
  }
};

const markMessagesAsRead = async () => {
  if (!conversation.value) return;
  try {
    await messageService.markMessagesAsRead(conversation.value.id);
    unreadCount.value = 0;
  } catch (err) {
    console.error('[ChatWidget] Failed to mark messages as read', err);
  }
};

const fetchMessages = async (id: string) => {
  try {
    messages.value = await messageService.getMessages(id);
    // Don't auto scroll here, will be done in initChat or toggleWidget
  } catch (err) {
    console.error('[ChatWidget] Failed to fetch messages', err);
  }
};

const subscribeToMessages = (conversationId: string) => {
  if (chatChannel) supabase.removeChannel(chatChannel);

  console.log('[ChatWidget] Subscribing to messages channel:', conversationId);

  chatChannel = supabase
    .channel(`public:messages:widget:${conversationId}`)
    .on(
      'postgres_changes',
      {
        event: 'INSERT',
        schema: 'public',
        table: 'messages',
        filter: `conversation_id=eq.${conversationId}`,
      },
      (payload) => {
        console.log('[ChatWidget] Realtime message received:', payload);
        const newMsg = payload.new as Message;
        if (!messages.value.find((m) => m.id === newMsg.id)) {
          messages.value.push(newMsg);
          scrollToBottom();

          // Increment unread count if message is from admin and widget is closed
          if (newMsg.sender_id !== authStore.user?.id && !isOpen.value) {
            unreadCount.value += 1;

            // Show toast notification
            toast.add({
              severity: 'info',
              summary: t('chat.new_message_summary'),
              detail: t('chat.new_message_detail'),
              life: 5000,
            });
          }
        }
      },
    )
    .on(
      'postgres_changes',
      {
        event: 'UPDATE',
        schema: 'public',
        table: 'conversations',
        filter: `id=eq.${conversationId}`,
      },
      (payload) => {
        console.log('[ChatWidget] Conversation updated:', payload);
        if (conversation.value) {
          conversation.value.last_message = payload.new.last_message;
          conversation.value.last_message_at = payload.new.last_message_at;
        }
      },
    )
    .subscribe((status) => {
      console.log('[ChatWidget] Channel subscription status:', status);
      if (status === 'SUBSCRIBED') {
        console.log('[ChatWidget] Successfully subscribed to messages channel');
      } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
        console.error('[ChatWidget] Channel subscription error:', status);
      }
    });
};

const sendMessage = async () => {
  if (!newMessageContent.value.trim() || !conversation.value) return;

  const content = newMessageContent.value;
  newMessageContent.value = '';
  loading.value = true;

  try {
    // If participant_b is null, assign admin to conversation on first message
    if (!conversation.value.participant_b) {
      const updatedConv = await messageService.assignAdminToConversation(conversation.value.id);
      if (updatedConv) {
        conversation.value.participant_b = updatedConv.participant_b;
      } else {
        // Admin not found, but still allow sending message with participant_b = null
        console.warn('[ChatWidget] Admin not found, sending message without assigning participant_b');
      }
    }

    const result = await messageService.sendMessage(conversation.value.id, content);
    console.log('[ChatWidget] Message sent successfully:', result);
    newMessageContent.value = '';
    scrollToBottom();
  } catch (err) {
    console.error('[ChatWidget] Failed to send message', err);
    const errorMessage = err instanceof Error ? err.message : t('chat.error_send');
    toast.add({
      severity: 'error',
      summary: 'Error',
      detail: errorMessage,
      life: 3000,
    });
    newMessageContent.value = content;
  } finally {
    loading.value = false;
  }
};

const scrollToBottom = () => {
  nextTick(() => {
    if (messageContainer.value) {
      messageContainer.value.scrollTop = messageContainer.value.scrollHeight;
    }
  });
};

// The launcher asks to open / close the chat
watch(chatToggleRequest, () => toggleWidget());

onUnmounted(() => {
  if (chatChannel) supabase.removeChannel(chatChannel);
});

watch(
  () => authStore.isAuthenticated,
  (val) => {
    if (!val) {
      isOpen.value = false;
      conversation.value = null;
      messages.value = [];
      unreadCount.value = 0;
      if (chatChannel) supabase.removeChannel(chatChannel);
    }
  },
);
</script>

<template>
  <div
    v-if="!authStore.isAuthenticated || can('message_add')"
    class="floating-btn fixed right-4 bottom-[84px] z-40 sm:right-6 sm:bottom-[92px]"
  >
    <!-- Chat Popup -->
    <Transition
      enter-active-class="transition duration-300 ease-out"
      enter-from-class="opacity-0 translate-y-10 scale-95"
      enter-to-class="opacity-100 translate-y-0 scale-100"
      leave-active-class="transition duration-200 ease-in"
      leave-from-class="opacity-100 translate-y-0 scale-100"
      leave-to-class="opacity-0 translate-y-10 scale-95"
    >
      <div
        v-if="isOpen"
        class="absolute right-0 bottom-0 flex h-[min(500px,calc(100dvh-120px))] w-[calc(100vw-2rem)] max-w-[400px] flex-col overflow-hidden rounded-3xl bg-white shadow-[0_20px_50px_rgba(0,0,0,0.15)]"
      >
        <!-- Header -->
        <div class="flex items-center gap-3 border-b border-gray-100 bg-white p-5 text-gray-900">
          <div class="flex-1">
            <p class="text-lg font-bold">Customer Service</p>
          </div>
          <button class="rounded-lg p-1 transition-colors hover:bg-gray-100" @click="isOpen = false">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
              <path d="M18 6L6 18M6 6l12 12" />
            </svg>
          </button>
        </div>

        <!-- Messages -->
        <div ref="messageContainer" class="flex-1 space-y-4 overflow-y-auto bg-[#99E5E9] p-5">
          <div v-if="loading" class="flex h-full items-center justify-center">
            <div class="h-6 w-6 animate-spin rounded-full border-2 border-[#00BFCB] border-t-transparent"></div>
          </div>

          <template v-else>
            <div v-if="messages.length === 0" class="flex h-full flex-col items-center justify-center text-center">
              <div class="mb-4 rounded-full bg-gray-100 p-4">
                <img src="/images/empty-chat.svg" class="h-12 w-12" />
              </div>
              <p class="text-sm font-medium text-gray-500">{{ $t('chat.welcome_message') }}</p>
            </div>

            <div
              v-for="msg in messages"
              :key="msg.id"
              class="flex"
              :class="msg.sender_id === authStore.user?.id ? 'justify-end' : 'justify-start'"
            >
              <div
                class="max-w-[85%] rounded-2xl px-4 py-2.5 text-sm shadow-sm"
                :class="
                  msg.sender_id === authStore.user?.id
                    ? 'rounded-tr-none bg-[#00BFCB] text-white'
                    : 'rounded-tl-none border border-gray-100 bg-white text-gray-800'
                "
              >
                {{ msg.content }}
                <div
                  class="mt-1 flex justify-end text-[9px] opacity-60"
                  :class="msg.sender_id === authStore.user?.id ? 'text-white' : 'text-gray-500'"
                >
                  {{ formatMessageTime(msg.created_at, locale) }}
                </div>
              </div>
            </div>
          </template>
        </div>

        <!-- Input -->
        <div class="bg-white p-4 pt-2">
          <form class="flex items-center gap-3" @submit.prevent="sendMessage">
            <input
              v-model="newMessageContent"
              type="text"
              :placeholder="$t('chat.placeholder')"
              class="flex-1 rounded-2xl bg-gray-50 px-5 py-3 text-sm transition-all focus:bg-white focus:ring-1 focus:ring-[#00BFCB] focus:outline-none"
            />
            <button
              class="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#00BFCB] text-white shadow-md transition-all hover:scale-105 active:scale-95 disabled:scale-100 disabled:opacity-50"
              :disabled="!newMessageContent.trim() || loading"
              type="submit"
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
                <path d="M22 2L11 13M22 2L15 22L11 13L2 9L22 2Z" />
              </svg>
            </button>
          </form>
        </div>
      </div>
    </Transition>
  </div>
</template>

<style scoped>
.overflow-y-auto::-webkit-scrollbar {
  width: 4px;
}
.overflow-y-auto::-webkit-scrollbar-track {
  background: transparent;
}
.overflow-y-auto::-webkit-scrollbar-thumb {
  background: #e5e7eb;
  border-radius: 10px;
}
</style>
