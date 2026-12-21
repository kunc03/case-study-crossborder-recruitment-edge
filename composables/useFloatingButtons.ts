/**
 * Shared state for the floating contact launcher (speed dial) and the widgets it opens.
 * - The launcher (GlobalContactLauncher) is the only floating button on screen.
 * - ChatWidget and ContactEmailButton only render their panel / dialog and react to this state.
 */
export const useFloatingButtons = () => {
  const chatOpen = useState<boolean>('fab-chat-open', () => false);
  const chatUnread = useState<number>('fab-chat-unread', () => 0);
  /** Incremented by the launcher to ask ChatWidget to run its toggle logic (auth check, init chat, ...). */
  const chatToggleRequest = useState<number>('fab-chat-toggle', () => 0);
  const emailModalOpen = useState<boolean>('fab-email-open', () => false);

  return { chatOpen, chatUnread, chatToggleRequest, emailModalOpen };
};
