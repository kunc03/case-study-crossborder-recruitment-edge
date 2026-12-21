import he from 'he';

export function extractTextFromHtml(htmlString?: string | null): string {
  if (!htmlString) return '';

  const matches = htmlString.match(/<p[^>]*>([\s\S]*?)<\/p>/gi);

  if (!matches) {
    return he.decode((htmlString || '').replace(/<[^>]+>/g, '').trim());
  }

  return matches
    .map((p) => he.decode((p || '').replace(/<[^>]+>/g, '').trim()))
    .filter((t) => t.length > 0)
    .join(' ');
}
