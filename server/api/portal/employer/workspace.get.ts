import { createError, defineEventHandler, getQuery } from 'h3';
import { getEmployerWorkspace, StoreHttpError } from '../../../utils/kbStore.ts';

export default defineEventHandler((event) => {
  const query = getQuery(event);
  const orgId = String(query.employer_org_id || 'org-mirai');
  try {
    return getEmployerWorkspace(orgId);
  } catch (err: any) {
    if (err instanceof StoreHttpError) {
      throw createError({ statusCode: err.statusCode, statusMessage: err.message, data: { message: err.message, code: err.code } });
    }
    throw err;
  }
});
