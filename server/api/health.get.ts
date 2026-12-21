import { defineEventHandler } from 'h3';

export default defineEventHandler(() => {
  return {
    status: 'ok',
    service: 'kakehashi-bridge-multi-portal-edge',
    portals: ['candidate', 'employer', 'admin'],
    mode: 'synthetic-demo-backend',
    timestamp: new Date().toISOString(),
  };
});
