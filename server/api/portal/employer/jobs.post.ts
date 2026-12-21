import { createError, defineEventHandler, readBody } from 'h3';
import { createEmployerJob, StoreHttpError } from '../../../utils/kbStore.ts';

export default defineEventHandler(async (event) => {
  const body = await readBody<any>(event);
  try {
    const job = createEmployerJob({
      employer_org_id: String(body?.employer_org_id || ''),
      title: String(body?.title || ''),
      prefecture: body?.prefecture,
      min_jlpt: body?.min_jlpt,
    });
    return { success: true, job };
  } catch (err: any) {
    if (err instanceof StoreHttpError) {
      throw createError({ statusCode: err.statusCode, statusMessage: err.message, data: { message: err.message, code: err.code } });
    }
    throw err;
  }
});
