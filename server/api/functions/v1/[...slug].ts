import { defineEventHandler, getMethod, getQuery, getRouterParam, readBody } from 'h3';
import { getKbDb } from '../../../utils/kbStore.ts';

export default defineEventHandler(async (event) => {
  const slug = (getRouterParam(event, 'slug') || '').replace(/^\/+|\/+$/g, '');
  const db = getKbDb();
  const body = getMethod(event) !== 'GET' ? await readBody<any>(event).catch(() => ({})) : {};

  if (slug === 'ga-analytics') {
    return {
      success: true,
      data: {
        activeUsers: 12840,
        pageViews: 48290,
        conversions: db.job_applications.length * 142,
        countries: [
          { country: 'Indonesia', users: 5420 },
          { country: 'Vietnam', users: 4190 },
          { country: 'Japan', users: 2150 },
          { country: 'China', users: 1080 },
        ],
        channels: [
          { channel: 'Organic Search', sessions: 19400 },
          { channel: 'Direct Portal', sessions: 11200 },
          { channel: 'Partner Schools', sessions: 9850 },
        ],
      },
    };
  }

  if (slug === 'stats/program') {
    return { success: true, data: db.program_stats };
  }

  if (slug === 'api/v1/documents') {
    return { success: true, data: db.user_documents };
  }

  if (slug === 'interviewer') {
    return {
      success: true,
      data: [
        { id: 'int-1', name: 'Haruka Takahashi', department: 'Mirai Precision Hiring', timezone: 'Asia/Tokyo' },
        { id: 'int-2', name: 'Kenji Sato', department: 'Aoi Care Talent Office', timezone: 'Asia/Tokyo' },
      ],
    };
  }

  if (slug === 'jitsi-token') {
    const room = body?.room || 'kb-mirai-nagoya-01';
    return {
      success: true,
      token: `kb-synthetic-jitsi-jwt-${room}`,
      room,
      expiresIn: 3600,
    };
  }

  if (slug === 'email-sender') {
    return {
      success: true,
      queued: true,
      mode: 'synthetic-demo-no-outbound-email',
      recipient: body?.to || 'candidate@kakehashi-bridge.example',
    };
  }

  if (slug.startsWith('check-email')) {
    const email = String(body?.email || getQuery(event).email || '').toLowerCase();
    const exists = db.profiles.some((p) => p.email?.toLowerCase() === email);
    return { success: true, exists };
  }

  if (slug === 'job-lists') {
    return {
      success: true,
      data: db.company_jobs.filter((j) => j.status === 'published' && !j.deleted_at),
    };
  }

  return {
    success: true,
    endpoint: slug,
    mode: 'synthetic-edge-function',
  };
});
