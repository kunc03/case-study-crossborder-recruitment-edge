import { createError, defineEventHandler, getRouterParam, readBody } from 'h3';
import { moderateCompanyJob, StoreHttpError } from '../../../../../utils/kbStore.ts';

export default defineEventHandler(async (event) => {
  const id = getRouterParam(event, 'id') || '';
  const body = await readBody<{ status?: 'published' | 'rejected' }>(event);
  const decision = body?.status === 'rejected' ? 'rejected' : 'published';
  try {
    const job = moderateCompanyJob(id, decision);
    return { success: true, job };
  } catch (err: any) {
    if (err instanceof StoreHttpError) {
      throw createError({ statusCode: err.statusCode, statusMessage: err.message, data: { message: err.message, code: err.code } });
    }
    throw err;
  }
});
