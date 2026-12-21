import DOMPurify from 'dompurify';

/**
 * Basic fallback sanitization if DOMPurify is unavailable (e.g. initial SSR before hydration)
 */
function sanitizeBasic(html: string): string {
  return html
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
    .replace(/<iframe\b[^<]*(?:(?!<\/iframe>)<[^<]*)*<\/iframe>/gi, '')
    .replace(/<object\b[^<]*(?:(?!<\/object>)<[^<]*)*<\/object>/gi, '')
    .replace(/<embed\b[^<]*(?:(?!<\/embed>)<[^<]*)*<\/embed>/gi, '')
    .replace(/\son\w+\s*=\s*(["'][^"']*["']|[^\s>]+)/gi, '')
    .replace(/href\s*=\s*(["'])\s*javascript:[^"']*\1/gi, 'href=""');
}

/**
 * Normalizes HTML lists and removes rogue line breaks/paragraphs produced by WYSIWYG editors (Quill/TipTap).
 * Solves the issue where bullets appear on a separate line from their text.
 */
export function normalizeHtmlLists(html: string): string {
  if (!html) return '';

  let normalized = html;

  // 1. Unwrap <p> directly inside <li>...</li> so paragraph tags don't create block line breaks after bullets
  normalized = normalized.replace(
    /<li([^>]*)>[\s\r\n]*<p[^>]*>([\s\S]*?)<\/p>[\s\r\n]*<\/li>/gi,
    (_match, attrs, content) => {
      return `<li${attrs}>${content}</li>`;
    },
  );

  // 2. Remove leading or trailing <br> tags immediately inside <li>...</li>
  normalized = normalized.replace(/<li([^>]*)>[\s\r\n]*(?:<br\s*\/?>[\s\r\n]*)+/gi, '<li$1>');
  normalized = normalized.replace(/(?:[\s\r\n]*<br\s*\/?>)+[\s\r\n]*<\/li>/gi, '</li>');

  // 3. Trim extra newlines/spaces immediately following <li> and preceding </li>
  normalized = normalized.replace(/<li([^>]*)>[\s\r\n]+/gi, '<li$1>');
  normalized = normalized.replace(/[\s\r\n]+<\/li>/gi, '</li>');

  // 4. Clean superfluous whitespace between list structural tags
  normalized = normalized.replace(/<\/li>\s+<li/gi, '</li><li');
  normalized = normalized.replace(/<ul([^>]*)>\s+<li/gi, '<ul$1><li');
  normalized = normalized.replace(/<ol([^>]*)>\s+<li/gi, '<ol$1><li');
  normalized = normalized.replace(/<\/li>\s+<\/ul>/gi, '</li></ul>');
  normalized = normalized.replace(/<\/li>\s+<\/ol>/gi, '</li></ol>');

  return normalized;
}

/**
 * Sanitize raw HTML string to prevent XSS attacks.
 * Safe for both client-side (DOMPurify) and server-side (fallback).
 */
export function sanitizeHtml(rawHtml?: string | null): string {
  if (!rawHtml) return '';

  const preCleaned = normalizeHtmlLists(rawHtml);

  if (typeof window !== 'undefined' && DOMPurify && typeof DOMPurify.sanitize === 'function') {
    return DOMPurify.sanitize(preCleaned, {
      ALLOWED_TAGS: [
        'p',
        'br',
        'strong',
        'b',
        'em',
        'i',
        'u',
        's',
        'strike',
        'h1',
        'h2',
        'h3',
        'h4',
        'h5',
        'h6',
        'ul',
        'ol',
        'li',
        'blockquote',
        'pre',
        'code',
        'a',
        'img',
        'table',
        'thead',
        'tbody',
        'tr',
        'th',
        'td',
        'span',
        'div',
      ],
      ALLOWED_ATTR: ['href', 'target', 'rel', 'src', 'alt', 'title', 'class', 'style'],
    });
  }

  return sanitizeBasic(preCleaned);
}

/**
 * Converts text containing Markdown lists (- , * , 1. ) or HTML tags
 * into clean, normalized, sanitized HTML for rendering.
 */
export function renderRichContent(content?: string | null): string {
  if (!content) return '';

  const trimmed = content.trim();
  if (!trimmed) return '';

  // Check if content already contains HTML tags
  const hasHtmlTag = /<[a-z][\s\S]*>/i.test(trimmed);

  if (hasHtmlTag) {
    return sanitizeHtml(trimmed);
  }

  // Parse markdown-like list & paragraph structure
  const lines = trimmed.split(/\r?\n/);
  let htmlResult = '';
  let inUl = false;
  let inOl = false;

  for (const line of lines) {
    const trimmedLine = line.trim();

    if (!trimmedLine) {
      if (inUl) {
        htmlResult += '</ul>';
        inUl = false;
      }
      if (inOl) {
        htmlResult += '</ol>';
        inOl = false;
      }
      continue;
    }

    const ulMatch = trimmedLine.match(/^[-*•]\s+(.*)$/);
    const olMatch = trimmedLine.match(/^\d+[.)]\s+(.*)$/);

    if (ulMatch) {
      if (inOl) {
        htmlResult += '</ol>';
        inOl = false;
      }
      if (!inUl) {
        htmlResult += '<ul>';
        inUl = true;
      }
      htmlResult += `<li>${ulMatch[1]}</li>`;
    } else if (olMatch) {
      if (inUl) {
        htmlResult += '</ul>';
        inUl = false;
      }
      if (!inOl) {
        htmlResult += '<ol>';
        inOl = true;
      }
      htmlResult += `<li>${olMatch[1]}</li>`;
    } else {
      if (inUl) {
        htmlResult += '</ul>';
        inUl = false;
      }
      if (inOl) {
        htmlResult += '</ol>';
        inOl = false;
      }
      htmlResult += `<p>${trimmedLine}</p>`;
    }
  }

  if (inUl) htmlResult += '</ul>';
  if (inOl) htmlResult += '</ol>';

  return sanitizeHtml(htmlResult);
}
