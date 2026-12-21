import { defineEventHandler, getMethod, getQuery, getRouterParam, readBody } from 'h3';
import { executePostgrest, type PostgrestFilter } from '../../../utils/kbStore.ts';

export default defineEventHandler(async (event) => {
  const table = getRouterParam(event, 'table') || '';
  const method = getMethod(event);

  if (method === 'POST') {
    const body = await readBody<any>(event).catch(() => ({}));
    if (body?.__postgrest) {
      return executePostgrest(table, body);
    }
    return executePostgrest(table, { method: 'INSERT', payload: body });
  }

  const query = getQuery(event);
  const filters: PostgrestFilter[] = [];
  for (const [key, val] of Object.entries(query)) {
    if (['select', 'order', 'limit'].includes(key)) continue;
    const sVal = String(val);
    if (sVal.startsWith('eq.')) {
      filters.push({ op: 'eq', column: key, value: sVal.slice(3) });
    }
  }

  return executePostgrest(table, {
    method: 'SELECT',
    select: query.select ? String(query.select) : '*',
    filters,
    limit: query.limit ? Number(query.limit) : undefined,
  });
});
