import { createError, defineEventHandler, getRouterParam, readBody } from 'h3';
import { StoreHttpError, transitionApplicationWithGuard } from '../../../../utils/kbStore.ts';

export default defineEventHandler(async (event) => {
  const id = getRouterParam(event, 'id') || '';
  const body = await readBody<any>(event);
  try {
    const updated = transitionApplicationWithGuard(id, {
      next_stage: body?.next_stage,
      actor_portal: body?.actor_portal,
      actor_org_id: body?.actor_org_id,
      actor_candidate_id: body?.actor_candidate_id,
      note: body?.note,
    });
    return { success: true, application: updated };
  } catch (err: any) {
    if (err instanceof StoreHttpError) {
      throw createError({
        statusCode: err.statusCode,
        statusMessage: err.message,
        data: { message: err.message, code: err.code },
      });
    }
    throw err;
  }
});
