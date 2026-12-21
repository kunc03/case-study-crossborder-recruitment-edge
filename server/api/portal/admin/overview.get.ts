import { defineEventHandler } from 'h3';
import { getAdminOverview } from '../../../utils/kbStore.ts';

export default defineEventHandler(() => {
  return getAdminOverview();
});
