import { defineEventHandler, getRouterParam, readBody } from 'h3';
import { executeRpc } from '../../../../utils/kbStore.ts';

export default defineEventHandler(async (event) => {
  const fn = getRouterParam(event, 'fn') || '';
  const body = await readBody<Record<string, any>>(event).catch(() => ({}));
  return executeRpc(fn, body || {});
});
