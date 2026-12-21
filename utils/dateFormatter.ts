import { parseISO, format, isToday, isYesterday } from 'date-fns';

export const formatMessageTime = (dateString: string | null | undefined, locale: string = 'en') => {
  if (!dateString) return '';

  const date = typeof dateString === 'string' ? parseISO(dateString) : new Date(dateString);

  if (isToday(date)) {
    return format(date, 'HH:mm');
  }

  if (isYesterday(date)) {
    return locale === 'id' ? 'Kemarin' : 'Yesterday';
  }

  return format(date, 'dd/MM/yy');
};
