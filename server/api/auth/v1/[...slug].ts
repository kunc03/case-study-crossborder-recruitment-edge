import { createError, defineEventHandler, getHeader, getRouterParam, readBody } from 'h3';
import { DEMO_USERS } from '../../../utils/kbSeed.ts';
import { getKbDb } from '../../../utils/kbStore.ts';

type PortalUserKey = keyof typeof DEMO_USERS;

function resolveDemoUserByEmailOrHint(email?: string, portal?: string) {
  const normalized = String(email || '').trim().toLowerCase();
  if (portal === 'admin' || normalized.includes('admin')) return DEMO_USERS.admin;
  if (portal === 'employer' || normalized.includes('employer') || normalized.includes('mirai')) return DEMO_USERS.employer;
  return DEMO_USERS.candidate;
}

function resolveUserFromToken(token?: string) {
  if (!token) return null;
  const clean = token.replace(/^Bearer\s+/i, '').trim();
  if (!clean) return null;
  if (clean.includes(':employer:')) return DEMO_USERS.employer;
  if (clean.includes(':admin:')) return DEMO_USERS.admin;
  if (clean.includes(':candidate:')) return DEMO_USERS.candidate;
  const db = getKbDb();
  const matchedProfile = db.profiles.find((p) => clean.includes(p.id));
  if (matchedProfile) {
    return {
      id: matchedProfile.id,
      email: matchedProfile.email,
      role: 'candidate',
      portal: 'candidate',
      candidate_id: matchedProfile.id,
      user_metadata: {
        full_name: matchedProfile.full_name,
        name: matchedProfile.full_name,
        avatar_url: matchedProfile.picture || '/images/character-1.svg',
      },
    };
  }
  return DEMO_USERS.candidate;
}

function buildSession(user: typeof DEMO_USERS[PortalUserKey] | any) {
  const portal = user.portal || 'candidate';
  return {
    access_token: `kb-demo-token:${portal}:${user.id}`,
    refresh_token: `kb-demo-refresh:${portal}:${user.id}`,
    token_type: 'bearer',
    expires_in: 3600,
    user,
  };
}

export default defineEventHandler(async (event) => {
  const slug = getRouterParam(event, 'slug') || '';
  const body = await readBody<any>(event).catch(() => ({}));

  if (slug === 'token') {
    const email = String(body?.email || '');
    const password = String(body?.password || '');
    if (!email || !password) {
      throw createError({ statusCode: 400, statusMessage: 'Email and password are required in demo login' });
    }
    const user = resolveDemoUserByEmailOrHint(email, body?.portal);
    return { user, session: buildSession(user) };
  }

  if (slug === 'signup') {
    const email = String(body?.email || 'new.talent@client.example');
    const fullName = body?.data?.full_name || email.split('@')[0] || 'New Demo Candidate';
    const db = getKbDb();
    const existing = db.profiles.find((p) => p.email?.toLowerCase() === email.toLowerCase());
    const id = existing?.id || `cand-user-${Date.now()}`;
    if (!existing) {
      db.profiles.push({
        id,
        full_name: fullName,
        email,
        jlpt_level: 'N4',
        country: 'Indonesia',
        picture: '/images/character-1.svg',
        registration_method: 'email',
        created_at: new Date().toISOString(),
      });
      db.user_role.push({
        id: `ur-${Date.now()}`,
        user_id: id,
        role_id: 'role-cand',
        role_name: 'candidate',
      });
    }
    const user = {
      id,
      email,
      role: 'candidate',
      portal: 'candidate' as const,
      candidate_id: id,
      user_metadata: {
        full_name: fullName,
        name: fullName,
        avatar_url: '/images/character-1.svg',
      },
    };
    return { user, session: buildSession(user) };
  }

  if (slug === 'otp') {
    return { ok: true, message: 'Synthetic demo OTP code ready: 123456' };
  }

  if (slug === 'verify-otp' || slug === 'oauth') {
    const user = resolveDemoUserByEmailOrHint(body?.email, body?.portal);
    return { user, session: buildSession(user) };
  }

  if (slug === 'user') {
    const authHeader = getHeader(event, 'authorization');
    const user = resolveUserFromToken(authHeader);
    return { user };
  }

  if (slug === 'logout') {
    return { ok: true };
  }

  return { ok: true, endpoint: slug };
});
