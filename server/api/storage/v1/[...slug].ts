import { defineEventHandler, getMethod, getRouterParam, readBody, setHeader } from 'h3';

const uploadedBlobs = new Map<string, { contentType: string; bytes: string }>();

export default defineEventHandler(async (event) => {
  const slug = getRouterParam(event, 'slug') || '';
  const method = getMethod(event);

  if (method === 'POST' && slug.startsWith('remove/')) {
    const body = await readBody<{ paths?: string[] }>(event).catch(() => ({ paths: [] }));
    for (const p of body?.paths || []) {
      uploadedBlobs.delete(p);
    }
    return { removed: body?.paths || [] };
  }

  if (method === 'POST' && slug.startsWith('object/')) {
    const key = slug.replace(/^object\/(public\/)?/, '');
    uploadedBlobs.set(key, {
      contentType: 'application/octet-stream',
      bytes: 'Synthetic uploaded file placeholder for Kakehashi Bridge demo.',
    });
    return { Key: key, Id: `demo-${Date.now()}` };
  }

  if (method === 'GET' && slug.startsWith('object/')) {
    if (slug.endsWith('.pdf')) {
      setHeader(event, 'content-type', 'application/pdf');
      return '%PDF-1.4\n% Kakehashi Bridge Synthetic Document Placeholder\n1 0 obj << /Type /Catalog >> endobj\ntrailer << /Root 1 0 R >>\n%%EOF';
    }
    setHeader(event, 'content-type', 'image/svg+xml; charset=utf-8');
    return `<svg xmlns="http://www.w3.org/2000/svg" width="480" height="300" viewBox="0 0 480 300">
  <rect width="480" height="300" rx="16" fill="#0f766e"/>
  <rect x="20" y="20" width="440" height="260" rx="12" fill="#f0fdfa" stroke="#14b8a6" stroke-width="2"/>
  <text x="240" y="135" text-anchor="middle" font-family="sans-serif" font-size="18" font-weight="bold" fill="#0f172a">Kakehashi Bridge Synthetic File</text>
  <text x="240" y="168" text-anchor="middle" font-family="monospace" font-size="12" fill="#475569">${slug.replace(/[<>&"]/g, '')}</text>
</svg>`;
  }

  return { ok: true, slug };
});
