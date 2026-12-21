import assert from 'node:assert/strict';
import { beforeEach, describe, it } from 'node:test';
import {
  createEmployerJob,
  executePostgrest,
  executeRpc,
  getAdminOverview,
  getEmployerWorkspace,
  moderateCompanyJob,
  resetKbDb,
  StoreHttpError,
  transitionApplicationWithGuard,
} from '../server/utils/kbStore.ts';

describe('Kakehashi Bridge Dummy Backend Store', () => {
  beforeEach(() => {
    resetKbDb();
  });

  it('hydrates nested PostgREST RBAC role_permissions joins for login gate', () => {
    const res = executePostgrest('user_role', {
      method: 'SELECT',
      select: 'role_name, roles(id, name, role_permissions(permission_id, permissions(name)))',
      filters: [{ op: 'eq', column: 'user_id', value: 'cand-user-0001-4000-8000-000000000001' }],
      single: true,
    });

    assert.equal(res.error, null);
    assert.equal(res.data.role_name, 'candidate');
    assert.equal(res.data.roles.role_permissions[0].permissions.name, 'user_login_register');
  });

  it('filters published company_jobs with !inner companies relation', () => {
    const res = executePostgrest('company_jobs', {
      method: 'SELECT',
      select: '*, companies!inner(id, company_name, company_status)',
      filters: [
        { op: 'eq', column: 'status', value: 'published' },
        { op: 'eq', column: 'companies.company_status', value: 'active' },
      ],
    });

    assert.equal(res.error, null);
    assert.equal(Array.isArray(res.data), true);
    assert.equal(res.data.length, 3);
    assert.equal(res.data.every((row: any) => row.status === 'published'), true);
  });

  it('isolates employer workspace and blocks cross-tenant stage transitions with HTTP 403', () => {
    const miraiWorkspace = getEmployerWorkspace('org-mirai');
    assert.equal(miraiWorkspace.applications.length, 1);
    assert.equal(miraiWorkspace.applications[0]?.application_id, 'app-demo-001');

    // Cross-tenant spoof attempt from org-aoi against org-mirai application
    assert.throws(
      () =>
        transitionApplicationWithGuard('app-demo-001', {
          next_stage: 'offer',
          actor_portal: 'employer',
          actor_org_id: 'org-aoi',
        }),
      (err: any) => err instanceof StoreHttpError && err.statusCode === 403,
    );

    // Valid tenant transition updates stage and reflects in Admin funnel metrics
    const updated = transitionApplicationWithGuard('app-demo-001', {
      next_stage: 'offer',
      actor_portal: 'employer',
      actor_org_id: 'org-mirai',
      note: 'Final robotics test passed',
    });
    assert.equal(updated.stage, 'offer');
    assert.equal(updated.status, 'offer_price');

    const overview = getAdminOverview();
    assert.equal(overview.metrics.byStage.offer, 1);
    assert.equal(
      overview.audit_logs.some((log: any) => log.action === 'tenant_violation_blocked'),
      true,
    );
  });

  it('creates pending employer requisition and publishes it to candidate job lists upon Admin moderation', () => {
    const created = createEmployerJob({
      employer_org_id: 'org-setouchi',
      title: 'Cold-Chain Forklift & PLC Technician',
      prefecture: 'Hyogo',
      min_jlpt: 'N4',
    });
    assert.equal(created.status, 'pending_review');

    const moderated = moderateCompanyJob(created.id, 'published');
    assert.equal(moderated.status, 'published');

    const candidateJobs = executePostgrest('company_jobs', {
      method: 'SELECT',
      select: '*',
      filters: [{ op: 'eq', column: 'status', value: 'published' }],
    });
    assert.equal(candidateJobs.data.some((j: any) => j.id === created.id), true);
  });

  it('executes interview availability and account deletion RPCs cleanly', () => {
    const weekdaySlots = executeRpc('get_available_interview_slots', { target_date: '2026-12-23' });
    assert.equal(Array.isArray(weekdaySlots.data), true);
    assert.ok(weekdaySlots.data.length > 0);

    const deletionReq = executeRpc('request_account_deletion', {});
    assert.equal(deletionReq.data.requested, true);

    const status = executeRpc('get_my_deletion_status', {});
    assert.equal(status.data.requested, true);
  });
});
