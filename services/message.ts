import { useSupabase } from '~/composables/useSupabase';
import { useAuthStore } from '~/stores/auth';

export interface Message {
  id: string;
  conversation_id: string;
  sender_id: string;
  content: string;
  is_read: boolean;
  created_at: string;
}

export interface Conversation {
  id: string;
  participant_a: string;
  participant_b: string | null;
  last_message: string | null;
  last_message_at: string;
  created_at: string;
  other_participant?: {
    id: string;
    full_name: string;
    picture: string;
  };
}

export class MessageService {
  private supabase = useSupabase();

  async getConversations() {
    const authStore = useAuthStore();
    const userId = authStore.user?.id;

    if (!userId) return [];

    const { data, error } = await this.supabase
      .from('conversations')
      .select(
        `
        *,
        participant_a_profile:profiles!participant_a(id, full_name, picture),
        participant_b_profile:profiles!participant_b(id, full_name, picture)
      `,
      )
      .or(`participant_a.eq.${userId},participant_b.eq.${userId}`)
      .order('last_message_at', { ascending: false });

    if (error) {
      console.error('[MessageService] Error fetching conversations:', error);
      throw error;
    }

    return (
      data as Array<
        Conversation & {
          participant_a_profile: { id: string; full_name: string; picture: string };
          participant_b_profile: { id: string; full_name: string; picture: string };
        }
      >
    ).map((conv) => {
      const isParticipantA = conv.participant_a === userId;
      return {
        ...conv,
        other_participant: isParticipantA ? conv.participant_b_profile : conv.participant_a_profile,
      };
    }) as Conversation[];
  }

  async getMessages(conversationId: string) {
    const { data, error } = await this.supabase
      .from('messages')
      .select('*')
      .eq('conversation_id', conversationId)
      .order('created_at', { ascending: true });

    if (error) {
      console.error('[MessageService] Error fetching messages:', error);
      throw error;
    }

    return data as Message[];
  }

  async sendMessage(conversationId: string, content: string) {
    const authStore = useAuthStore();
    const userId = authStore.user?.id;

    if (!userId) throw new Error('User not authenticated');

    console.log('[MessageService] Sending message:', {
      conversationId,
      senderId: userId,
      content,
    });

    const { data, error } = await this.supabase
      .from('messages')
      .insert({
        conversation_id: conversationId,
        sender_id: userId,
        content: content,
      } as never)
      .select()
      .single();

    if (error) {
      console.error('[MessageService] Error sending message:', error);
      throw new Error(error.message);
    }

    console.log('[MessageService] Message sent successfully:', data);
    return data as Message;
  }

  async getAdminUser() {
    const { data, error } = await this.supabase
      .from('user_role')
      .select('user_id, profiles(id, full_name, picture)')
      .eq('role_name', 'admin')
      .limit(1)
      .maybeSingle();

    if (error) {
      console.error('[MessageService] Error fetching admin user:', error);
      return null;
    }

    return (
      (data as { user_id: string; profiles: { id: string; full_name: string; picture: string } } | null)?.profiles ??
      null
    );
  }

  async getOrCreateConversationWithAdmin() {
    const authStore = useAuthStore();
    const userId = authStore.user?.id;
    if (!userId) {
      console.warn('[MessageService] No user ID found');
      return null;
    }

    console.log('[MessageService] Getting or creating conversation for user:', userId);

    const admin = await this.getAdminUser();
    if (!admin) {
      console.warn('[MessageService] No admin found, will create conversation with participant_b = null');
    }

    // Priority 1: Check ALL conversations for this user (regardless of participant_b)
    // This finds conversations with admin, other users, or null participant_b
    const { data: allUserConversations, error: allError } = await this.supabase
      .from('conversations')
      .select('*')
      .eq('participant_a', userId)
      .order('last_message_at', { ascending: false });

    if (allError) {
      console.error('[MessageService] Error fetching user conversations:', allError);
    } else {
      console.log('[MessageService] Found conversations:', allUserConversations?.length || 0, allUserConversations);

      if (allUserConversations && allUserConversations.length > 0) {
        // Return the most recent conversation
        const mostRecent = allUserConversations[0];
        console.log('[MessageService] Using most recent conversation:', mostRecent.id);
        return {
          ...mostRecent,
          other_participant: admin || { id: '', full_name: 'Admin', picture: '' },
        } as Conversation;
      }
    }

    // Priority 2: Check if conversation exists where user is participant_b (assigned by admin)
    if (admin) {
      const { data: assignedConv, error: assignedError } = await this.supabase
        .from('conversations')
        .select('*')
        .eq('participant_b', userId)
        .order('last_message_at', { ascending: false })
        .maybeSingle();

      if (assignedError) {
        console.error('[MessageService] Error checking assigned conversation:', assignedError);
      }

      if (assignedConv) {
        console.log('[MessageService] Found conversation where user is participant_b:', assignedConv.id);
        return {
          ...assignedConv,
          other_participant: admin,
        } as Conversation;
      }
    }

    // Priority 3: Create new conversation with participant_b = null (first message flow)
    console.log('[MessageService] Creating new conversation with participant_b = null');
    const { data: created, error } = await this.supabase
      .from('conversations')
      .insert({
        participant_a: userId,
        participant_b: null,
      } as never)
      .select()
      .single();

    if (error) {
      console.error('[MessageService] Error creating conversation:', error);
      throw new Error(error.message);
    }

    console.log('[MessageService] Created new conversation:', (created as Conversation)?.id);
    return {
      ...(created as Conversation),
      other_participant: admin || { id: '', full_name: 'Admin', picture: '' },
    } as Conversation;
  }

  async assignAdminToConversation(conversationId: string) {
    console.log('[MessageService] Assigning admin to conversation:', conversationId);

    const admin = await this.getAdminUser();
    if (!admin) {
      console.warn('[MessageService] No admin found, conversation will remain without participant_b');
      return null;
    }

    const { data, error } = await this.supabase
      .from('conversations')
      .update({ participant_b: admin.id } as never)
      .eq('id', conversationId)
      .select()
      .single();

    if (error) {
      console.error('[MessageService] Error assigning admin to conversation:', error);
      throw new Error(error.message);
    }

    console.log('[MessageService] Admin assigned successfully:', data);
    return data as Conversation;
  }

  async getUnreadMessageCount(conversationId: string) {
    const authStore = useAuthStore();
    const userId = authStore.user?.id;

    if (!userId) return 0;

    const { count, error } = await this.supabase
      .from('messages')
      .select('*', { count: 'exact', head: true })
      .eq('conversation_id', conversationId)
      .neq('sender_id', userId)
      .eq('is_read', false);

    if (error) {
      console.error('[MessageService] Error fetching unread count:', error);
      return 0;
    }

    return count || 0;
  }

  async markMessagesAsRead(conversationId: string) {
    const authStore = useAuthStore();
    const userId = authStore.user?.id;

    if (!userId) return;

    const { error } = await this.supabase
      .from('messages')
      .update({ is_read: true } as never)
      .eq('conversation_id', conversationId)
      .neq('sender_id', userId)
      .eq('is_read', false);

    if (error) {
      console.error('[MessageService] Error marking messages as read:', error);
    } else {
      console.log('[MessageService] Messages marked as read');
    }
  }
}
