import { createSeedKbDataset, DEMO_USERS, type KbDataset } from './kbSeed.ts';
import { authorizeApplicationAccess } from '../../src/portalRouterGuard.ts';
import { transitionApplicationStage } from '../../src/applicationPipeline.ts';
import { aggregatePipelineMetrics } from '../../src/matchingFilterEngine.ts';
import type { ApplicationStage, JobApplicationRecord, PortalSessionClaim } from '../../src/types.ts';

export class StoreHttpError extends Error {
  statusCode: number;
  code: string;

  constructor(statusCode: number, message: string, code = 'ERR_STORE') {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
  }
}

type ExtendedDataset = KbDataset & Record<string, any[]>;

interface SelectJoin {
  alias: string;
  table: string;
  inner: boolean;
  fkHint?: string;
  columns: string[];
  joins: SelectJoin[];
}

interface ParsedSelect {
  columns: string[];
  joins: SelectJoin[];
}

export interface PostgrestFilter {
  op: 'eq' | 'neq' | 'gt' | 'gte' | 'lt' | 'lte' | 'like' | 'ilike' | 'in' | 'is' | 'not_is' | 'or';
  column: string;
  value: unknown;
}

export interface PostgrestOrder {
  column: string;
  ascending?: boolean;
  nullsFirst?: boolean;
}

export interface PostgrestRequestBody {
  method?: 'SELECT' | 'INSERT' | 'UPDATE' | 'UPSERT' | 'DELETE';
  select?: string;
  count?: 'exact' | 'planned' | 'estimated';
  head?: boolean;
  filters?: PostgrestFilter[];
  orders?: PostgrestOrder[];
  limit?: number;
  range?: [number, number];
  payload?: any;
  upsert?: boolean;
  onConflict?: string;
  single?: boolean;
  maybeSingle?: boolean;
}

let _db: ExtendedDataset | null = null;
const _deletedAccounts = new Map<string, { requestedAt: string }>();

function buildInitialDb(): ExtendedDataset {
  const seed = createSeedKbDataset() as ExtendedDataset;

  // Enrich job_postings with salary_start/salary_end aliases expected by some components
  for (const job of seed.job_postings) {
    if (job.salary_start === undefined) job.salary_start = job.salary_min ?? 230000;
    if (job.salary_end === undefined) job.salary_end = job.salary_max ?? 310000;
    if (job.salary === undefined) job.salary = job.salary_min ?? 240000;
  }

  for (const app of seed.job_applications) {
    if (!app.application_id) app.application_id = app.id;
  }

  // Ensure optional CMS/statistical/legal tables exist cleanly
  if (!seed.statistics) {
    seed.statistics = [
      { id: 'stat-1', code: 'placement_sectors', title: '2026 Placement Demand by Sector', is_active: true, sort_order: 1 },
      { id: 'stat-2', code: 'jlpt_readiness', title: 'Candidate Language Proficiency Breakdown', is_active: true, sort_order: 2 },
    ];
  }
  if (!seed.statistic_items) {
    seed.statistic_items = [
      { id: 'si-1', statistic_id: 'stat-1', label: 'Robotics & CNC', value: 42, percentage: 42, color: '#0098a1', sort_order: 1 },
      { id: 'si-2', statistic_id: 'stat-1', label: 'Caregiving (Kaigo)', value: 34, percentage: 34, color: '#1b6d6b', sort_order: 2 },
      { id: 'si-3', statistic_id: 'stat-1', label: 'Cold-Chain Logistics', value: 24, percentage: 24, color: '#38bdf8', sort_order: 3 },
      { id: 'si-4', statistic_id: 'stat-2', label: 'JLPT N2+', value: 28, percentage: 28, color: '#0f766e', sort_order: 1 },
      { id: 'si-5', statistic_id: 'stat-2', label: 'JLPT N3', value: 46, percentage: 46, color: '#0098a1', sort_order: 2 },
      { id: 'si-6', statistic_id: 'stat-2', label: 'JLPT N4', value: 26, percentage: 26, color: '#64748b', sort_order: 3 },
    ];
  }
  if (!seed.statistics_translation) seed.statistics_translation = [];
  if (!seed.statistic_items_translation) seed.statistic_items_translation = [];
  if (!seed.terms_and_conditions) {
    seed.terms_and_conditions = [
      {
        id: 'tc-user',
        type: 'user',
        content:
          '<h3>Kakehashi Bridge Synthetic Terms of Service</h3><p>This running demo uses synthetic, anonymized cross-border recruitment data stored purely in memory.</p>',
      },
    ];
  }
  if (!seed.visa_renewals) seed.visa_renewals = [];
  if (!seed.cv_work_experiences) seed.cv_work_experiences = [];
  if (!seed.cv_family_members) seed.cv_family_members = [];
  if (!seed.cv_education_histories) seed.cv_education_histories = [];

  return seed;
}

export function getKbDb(): ExtendedDataset {
  if (!_db) {
    _db = buildInitialDb();
  }
  return _db;
}

export function resetKbDb(): ExtendedDataset {
  _deletedAccounts.clear();
  _db = buildInitialDb();
  return _db;
}

function getTable(db: ExtendedDataset, name: string): any[] {
  if (!db[name]) {
    db[name] = [];
  }
  return db[name];
}

function splitTopLevelCommas(input: string): string[] {
  const parts: string[] = [];
  let depth = 0;
  let current = '';
  for (const ch of input) {
    if (ch === '(') depth++;
    else if (ch === ')') depth = Math.max(0, depth - 1);

    if (ch === ',' && depth === 0) {
      if (current.trim()) parts.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  if (current.trim()) parts.push(current.trim());
  return parts;
}

function parseSelectClause(selectExpr?: string): ParsedSelect {
  if (!selectExpr || !selectExpr.trim()) {
    return { columns: ['*'], joins: [] };
  }

  const columns: string[] = [];
  const joins: SelectJoin[] = [];

  for (const token of splitTopLevelCommas(selectExpr)) {
    const openIdx = token.indexOf('(');
    if (openIdx === -1) {
      columns.push(token);
      continue;
    }

    const header = token.slice(0, openIdx).trim();
    const lastClose = token.lastIndexOf(')');
    const body = lastClose > openIdx ? token.slice(openIdx + 1, lastClose) : '';

    let alias = header;
    let targetExpr = header;
    const colonIdx = header.indexOf(':');
    if (colonIdx !== -1) {
      alias = header.slice(0, colonIdx).trim();
      targetExpr = header.slice(colonIdx + 1).trim();
    }

    const inner = targetExpr.includes('!inner');
    const cleanTarget = targetExpr.replace(/!inner/g, '');
    const bangParts = cleanTarget.split('!');
    const table = bangParts[0]!.trim();
    const fkHint = bangParts[1]?.trim();

    if (colonIdx === -1) {
      alias = table;
    }

    const nested = parseSelectClause(body);
    joins.push({
      alias,
      table,
      inner,
      fkHint,
      columns: nested.columns,
      joins: nested.joins,
    });
  }

  return { columns: columns.length ? columns : ['*'], joins };
}

function projectRow(row: Record<string, any>, columns: string[]): Record<string, any> {
  if (!columns.length || columns.includes('*')) {
    return { ...row };
  }
  const out: Record<string, any> = {};
  for (const col of columns) {
    if (col in row) {
      out[col] = row[col];
    }
  }
  return out;
}

function resolveManyToOneFk(parentTable: string, join: SelectJoin, parentRow: any, db: ExtendedDataset): any | null {
  const targetRows = getTable(db, join.table);

  if (join.table === 'roles' && parentRow.role_id) {
    return targetRows.find((r) => r.id === parentRow.role_id) || null;
  }
  if (join.table === 'permissions' && parentRow.permission_id) {
    return targetRows.find((r) => r.id === parentRow.permission_id) || null;
  }
  if (join.table === 'companies' && parentRow.company_id) {
    return targetRows.find((r) => r.id === parentRow.company_id) || null;
  }
  if (join.table === 'job_postings' && parentRow.job_id) {
    return targetRows.find((r) => r.id === parentRow.job_id) || null;
  }
  if (join.table === 'payment_plans') {
    if (!parentRow.payment_plan_id) return null;
    return targetRows.find((r) => r.id === parentRow.payment_plan_id) || null;
  }
  if (join.table === 'news_categories' && parentRow.category_id) {
    return targetRows.find((r) => r.id === parentRow.category_id) || null;
  }
  if (join.table === 'faq_categories' && parentRow.category_id) {
    return targetRows.find((r) => r.id === parentRow.category_id) || null;
  }
  if (join.table === 'guides' && parentRow.guide_id) {
    return targetRows.find((r) => r.id === parentRow.guide_id) || null;
  }
  if (join.table === 'profiles') {
    const fkCol = join.fkHint;
    if (fkCol && parentRow[fkCol]) {
      return targetRows.find((r) => r.id === parentRow[fkCol]) || null;
    }
    if (parentRow.user_id) {
      return targetRows.find((r) => r.id === parentRow.user_id) || null;
    }
  }
  if (parentTable === 'job_applications' && join.table === 'profiles' && parentRow.user_id) {
    return targetRows.find((r) => r.id === parentRow.user_id) || null;
  }

  return undefined;
}

const ONE_TO_MANY_FK_MAP: Record<string, string> = {
  role_permissions: 'role_id',
  companies_translation: 'company_id',
  company_branches: 'company_id',
  company_jobs: 'company_id',
  job_postings: 'company_id',
  job_photos: 'job_posting_id',
  job_posting_translations: 'job_posting_id',
  guides_translation: 'guide_id',
  steps_translation: 'step_id',
  step_guides: 'step_id',
  whyjapan_images: 'whyjapan_id',
  whyjapan_translation: 'whyjapan_id',
  landing_why_kakehashi_translation: 'landing_why_kakehashi_id',
  program_stats_translation: 'program_stat_id',
  statistic_items: 'statistic_id',
  statistics_translation: 'statistic_id',
  statistic_items_translation: 'statistic_item_id',
  talent_showcases_translation: 'talent_showcase_id',
  talent_showcase_hobbies: 'talent_showcase_id',
  talent_showcase_hobbies_translation: 'talent_showcase_hobby_id',
  application_files: 'job_application_id',
  interview_reservation: 'job_application_id',
  company_interview_reservation: 'job_application_id',
};

function attachRelations(
  parentTable: string,
  rawRow: any,
  projectedRow: any,
  joins: SelectJoin[],
  db: ExtendedDataset,
  filters: PostgrestFilter[],
): { hydrated: any; dropForInner: boolean } {
  let dropForInner = false;
  const out = { ...projectedRow };

  for (const join of joins) {
    const dottedFilters = filters.filter(
      (f) => f.column.startsWith(`${join.table}.`) || f.column.startsWith(`${join.alias}.`),
    );

    const manyToOne = resolveManyToOneFk(parentTable, join, rawRow, db);
    if (manyToOne !== undefined) {
      if (!manyToOne) {
        out[join.alias] = null;
        if (join.inner) dropForInner = true;
        continue;
      }

      const normalizedSubFilters = dottedFilters.map((f) => ({
        ...f,
        column: f.column.replace(`${join.table}.`, '').replace(`${join.alias}.`, ''),
      }));
      if (normalizedSubFilters.length > 0 && !normalizedSubFilters.every((f) => matchesFilter(manyToOne, f))) {
        out[join.alias] = null;
        if (join.inner) dropForInner = true;
        continue;
      }

      const projected = projectRow(manyToOne, join.columns);
      const sub = attachRelations(join.table, manyToOne, projected, join.joins, db, filters);
      if (join.inner && sub.dropForInner) {
        dropForInner = true;
      }
      out[join.alias] = sub.hydrated;
      continue;
    }

    const childRows = getTable(db, join.table);
    const fkCol = ONE_TO_MANY_FK_MAP[join.table];
    let related = fkCol
      ? childRows.filter((c) => c[fkCol] === rawRow.id)
      : childRows.filter((c) => c[`${parentTable.replace(/s$/, '')}_id`] === rawRow.id);

    if (dottedFilters.length > 0) {
      const normalizedSubFilters = dottedFilters.map((f) => ({
        ...f,
        column: f.column.replace(`${join.table}.`, '').replace(`${join.alias}.`, ''),
      }));
      related = related.filter((c) => normalizedSubFilters.every((f) => matchesFilter(c, f)));
    }

    const hydratedChildren = related.map((child) => {
      const projected = projectRow(child, join.columns);
      return attachRelations(join.table, child, projected, join.joins, db, filters).hydrated;
    });

    if (join.inner && hydratedChildren.length === 0) {
      dropForInner = true;
    }
    out[join.alias] = hydratedChildren;
  }

  return { hydrated: out, dropForInner };
}

function parseOrClause(row: any, orExpr: string): boolean {
  const branches = orExpr.split(',').map((s) => s.trim()).filter(Boolean);
  return branches.some((branch) => {
    const firstDot = branch.indexOf('.');
    const secondDot = firstDot !== -1 ? branch.indexOf('.', firstDot + 1) : -1;
    if (firstDot === -1 || secondDot === -1) return false;
    const col = branch.slice(0, firstDot);
    const op = branch.slice(firstDot + 1, secondDot) as PostgrestFilter['op'];
    let val: any = branch.slice(secondDot + 1);
    if (val === 'true') val = true;
    else if (val === 'false') val = false;
    else if (val === 'null') val = null;
    return matchesFilter(row, { op, column: col, value: val });
  });
}

function getNestedValue(row: any, column: string): any {
  if (!column.includes('.')) return row?.[column];
  return column.split('.').reduce((acc, part) => (acc && typeof acc === 'object' ? acc[part] : undefined), row);
}

function matchesFilter(row: any, filter: PostgrestFilter): boolean {
  if (filter.op === 'or') {
    return parseOrClause(row, String(filter.value || ''));
  }

  // Skip dotted relation filters at flat stage if relation isn't hydrated on raw row yet
  if (filter.column.includes('.') && !(filter.column.split('.')[0]! in row)) {
    return true;
  }

  const actual = getNestedValue(row, filter.column);
  const expected = filter.value;

  switch (filter.op) {
    case 'eq':
      return actual === expected || String(actual ?? '') === String(expected ?? '');
    case 'neq':
      return actual !== expected;
    case 'gt':
      return Number(actual) > Number(expected) || String(actual) > String(expected);
    case 'gte':
      return Number(actual) >= Number(expected) || String(actual) >= String(expected);
    case 'lt':
      return Number(actual) < Number(expected) || String(actual) < String(expected);
    case 'lte':
      return Number(actual) <= Number(expected) || String(actual) <= String(expected);
    case 'like':
    case 'ilike': {
      const pattern = String(expected || '')
        .replace(/[.+^${}()|[\]\\]/g, '\\$&')
        .replace(/%/g, '.*');
      const regex = new RegExp(`^${pattern}$`, filter.op === 'ilike' ? 'i' : '');
      return regex.test(String(actual ?? ''));
    }
    case 'in': {
      const list = Array.isArray(expected) ? expected : [];
      return list.includes(actual);
    }
    case 'is':
      if (expected === null) return actual === null || actual === undefined;
      return actual === expected;
    case 'not_is':
      if (expected === null) return actual !== null && actual !== undefined;
      return actual !== expected;
    default:
      return true;
  }
}

export function executePostgrest(table: string, body: PostgrestRequestBody = {}) {
  const db = getKbDb();
  const rows = getTable(db, table);
  const method = body.method || 'SELECT';
  const filters = body.filters || [];

  if (method === 'INSERT') {
    const items = Array.isArray(body.payload) ? body.payload : [body.payload];
    const inserted: any[] = [];
    for (const item of items) {
      if (!item || typeof item !== 'object') continue;
      const now = new Date().toISOString();
      const id = item.id || `${table.slice(0, 4)}-${Date.now()}-${Math.floor(Math.random() * 10000)}`;
      const record = {
        created_at: now,
        updated_at: now,
        ...item,
        id,
      };
      if (table === 'job_applications') {
        record.application_id = record.application_id || id;
        record.stage = record.stage || 'submitted';
        record.status = record.status || 'submitted';
        record.audit_log = record.audit_log || [
          {
            fromStage: null,
            toStage: 'submitted',
            actorPortal: 'candidate',
            actorUserId: record.user_id || DEMO_USERS.candidate.id,
            timestampIso: now,
            note: 'Submitted via Candidate Portal',
          },
        ];
      }
      rows.push(record);
      inserted.push(record);
    }
    if (body.single || body.maybeSingle) {
      return { data: inserted[0] ?? null, error: null, status: 201 };
    }
    return { data: body.select ? inserted : inserted, error: null, status: 201 };
  }

  if (method === 'UPSERT') {
    const conflictCol = body.onConflict || 'id';
    const items = Array.isArray(body.payload) ? body.payload : [body.payload];
    const results: any[] = [];
    for (const item of items) {
      if (!item || typeof item !== 'object') continue;
      const idx = rows.findIndex((r) => item[conflictCol] !== undefined && r[conflictCol] === item[conflictCol]);
      const now = new Date().toISOString();
      if (idx !== -1) {
        rows[idx] = { ...rows[idx], ...item, updated_at: now };
        results.push(rows[idx]);
      } else {
        const record = {
          id: item.id || `${table.slice(0, 4)}-${Date.now()}`,
          created_at: now,
          updated_at: now,
          ...item,
        };
        rows.push(record);
        results.push(record);
      }
    }
    if (body.single || body.maybeSingle) {
      return { data: results[0] ?? null, error: null, status: 200 };
    }
    return { data: results, error: null, status: 200 };
  }

  if (method === 'UPDATE') {
    const updated: any[] = [];
    const now = new Date().toISOString();
    for (let i = 0; i < rows.length; i++) {
      if (filters.every((f) => matchesFilter(rows[i], f))) {
        rows[i] = { ...rows[i], ...body.payload, updated_at: now };
        updated.push(rows[i]);
      }
    }
    if (body.single) {
      return { data: updated[0] ?? null, error: null, status: 200 };
    }
    return { data: updated, error: null, status: 200 };
  }

  if (method === 'DELETE') {
    const deleted: any[] = [];
    for (let i = rows.length - 1; i >= 0; i--) {
      if (filters.every((f) => matchesFilter(rows[i], f))) {
        deleted.unshift(rows[i]);
        rows.splice(i, 1);
      }
    }
    return { data: deleted, error: null, status: 200 };
  }

  // SELECT
  const parsed = parseSelectClause(body.select);
  let matched: any[] = [];

  for (const row of rows) {
    if (!filters.every((f) => matchesFilter(row, f))) continue;
    const baseProjected = projectRow(row, parsed.columns);
    const { hydrated, dropForInner } = attachRelations(table, row, baseProjected, parsed.joins, db, filters);
    if (dropForInner) continue;
    matched.push(hydrated);
  }

  if (body.orders && body.orders.length > 0) {
    matched.sort((a, b) => {
      for (const ord of body.orders!) {
        const av = getNestedValue(a, ord.column);
        const bv = getNestedValue(b, ord.column);
        if (av === bv) continue;
        if (av === null || av === undefined) return ord.nullsFirst ? -1 : 1;
        if (bv === null || bv === undefined) return ord.nullsFirst ? 1 : -1;
        const cmp = av < bv ? -1 : 1;
        return ord.ascending === false ? -cmp : cmp;
      }
      return 0;
    });
  }

  const totalCount = matched.length;

  if (body.range && body.range.length === 2) {
    const [from, to] = body.range;
    matched = matched.slice(from, to + 1);
  } else if (typeof body.limit === 'number') {
    matched = matched.slice(0, body.limit);
  }

  if (body.head) {
    return { data: null, error: null, count: totalCount, status: 200 };
  }

  if (body.single) {
    if (matched.length === 0) {
      return {
        data: null,
        error: { message: `Row not found in ${table}`, code: 'PGRST116', status: 404 },
        status: 404,
      };
    }
    return { data: matched[0], error: null, count: totalCount, status: 200 };
  }

  if (body.maybeSingle) {
    return { data: matched[0] ?? null, error: null, count: totalCount, status: 200 };
  }

  return { data: matched, error: null, count: totalCount, status: 200 };
}

export function executeRpc(fnName: string, params: Record<string, any> = {}) {
  const db = getKbDb();

  switch (fnName) {
    case 'get_my_deletion_status': {
      const uid = params.user_id || DEMO_USERS.candidate.id;
      const entry = _deletedAccounts.get(uid);
      return { data: entry ? { requested: true, scheduled_at: entry.requestedAt } : { requested: false, scheduled_at: null }, error: null };
    }
    case 'request_account_deletion': {
      const uid = params.user_id || DEMO_USERS.candidate.id;
      const requestedAt = new Date().toISOString();
      _deletedAccounts.set(uid, { requestedAt });
      return { data: { requested: true, scheduled_at: requestedAt }, error: null };
    }
    case 'cancel_account_deletion': {
      const uid = params.user_id || DEMO_USERS.candidate.id;
      _deletedAccounts.delete(uid);
      return { data: { cancelled: true }, error: null };
    }
    case 'unsubscribe_user_via_token':
      return { data: true, error: null };
    case 'get_available_interview_slots': {
      const targetDate = String(params.target_date || '');
      const dayOfWeek = targetDate ? new Date(`${targetDate}T00:00:00Z`).getUTCDay() : 1;
      // Weekdays available, weekends unavailable
      if (dayOfWeek === 0 || dayOfWeek === 6) {
        return { data: [], error: null };
      }
      return {
        data: [
          { id: 'slot-1000', slot_time: '10:00:00', slot_time_indo: '08:00:00', available: true },
          { id: 'slot-1400', slot_time: '14:00:00', slot_time_indo: '12:00:00', available: true },
          { id: 'slot-1630', slot_time: '16:30:00', slot_time_indo: '14:30:00', available: true },
        ],
        error: null,
      };
    }
    case 'assign_interview_reservation': {
      const now = new Date().toISOString();
      const reservation = {
        id: `res-${Date.now()}`,
        job_application_id: params.p_job_application_id,
        user_id: params.p_user_id,
        date: params.p_date,
        start_time_japan: params.p_start_time,
        room_name: `kb-interview-${params.p_user_id}-${now.slice(0, 10).replace(/-/g, '')}`,
        created_at: now,
      };
      db.interview_reservation.push(reservation);
      const app = db.job_applications.find(
        (a) => a.id === params.p_job_application_id || a.application_id === params.p_job_application_id,
      );
      if (app) {
        app.status = 'company_interview_scheduled';
        app.stage = 'interview';
        app.interview_room = reservation.room_name;
        app.interview_schedule = `${params.p_date} ${params.p_start_time} JST`;
      }
      return { data: reservation, error: null };
    }
    default:
      return { data: { ok: true, fn: fnName }, error: null };
  }
}

export function getEmployerWorkspace(employerOrgId: string) {
  const db = getKbDb();
  const org = db.companies.find((c) => c.id === employerOrgId);
  if (!org) {
    throw new StoreHttpError(404, `Unknown employer organization: ${employerOrgId}`, 'ERR_ORG_NOT_FOUND');
  }
  const applications = db.job_applications.filter((a) => a.employer_org_id === employerOrgId);
  const jobs = db.company_jobs
    .filter((j) => j.company_id === employerOrgId && !j.deleted_at)
    .map((j) => ({ ...j, company_name: org.company_name }));
  return { employer: org, applications, jobs };
}

export function createEmployerJob(input: {
  employer_org_id: string;
  title: string;
  prefecture?: string;
  min_jlpt?: string;
}) {
  const db = getKbDb();
  const org = db.companies.find((c) => c.id === input.employer_org_id);
  if (!org) {
    throw new StoreHttpError(404, `Unknown employer organization: ${input.employer_org_id}`, 'ERR_ORG_NOT_FOUND');
  }
  const title = (input.title || '').trim();
  if (!title) {
    throw new StoreHttpError(400, 'Job requisition title is required', 'ERR_INVALID_TITLE');
  }

  const now = new Date().toISOString();
  const newJob = {
    id: `cjob-${Date.now().toString().slice(-4)}`,
    company_id: input.employer_org_id,
    title,
    job_name: title,
    industry: org.industry_sector || 'General Technical',
    job_type: 'Full-time (SSW)',
    prefecture: input.prefecture || org.prefecture || 'Aichi',
    city: org.city || 'Nagoya',
    min_jlpt: input.min_jlpt || 'N3',
    salary_min: 250000,
    salary_max: 320000,
    recruitment_count: 5,
    recommended: false,
    status: 'pending_review',
    description: `<p>Cross-border requisition submitted by ${org.company_name}. Pending Admin quality review.</p>`,
    created_at: now,
    deleted_at: null,
  };
  db.company_jobs.unshift(newJob);

  db.admin_activity_logs.unshift({
    id: `aal-${Date.now()}`,
    action: 'requisition_submitted',
    resource: 'company_jobs',
    detail: `${org.company_name} submitted new requisition "${title}" (${newJob.id}) awaiting Admin approval.`,
    created_at: now,
  });

  return newJob;
}

const STAGE_TO_PORTAL_STATUS: Record<ApplicationStage, string> = {
  draft: 'draft',
  submitted: 'submitted',
  screening: 'company_interview',
  interview: 'company_interview_scheduled',
  offer: 'offer_price',
  placed: 'goto_japan',
  rejected: 'company_interview_rejected',
  withdrawn: 'withdrawn',
};

export function transitionApplicationWithGuard(
  appId: string,
  input: {
    next_stage: ApplicationStage;
    actor_portal?: 'candidate' | 'employer' | 'admin';
    actor_org_id?: string;
    actor_candidate_id?: string;
    note?: string;
  },
) {
  const db = getKbDb();
  const idx = db.job_applications.findIndex((a) => a.id === appId || a.application_id === appId);
  if (idx === -1) {
    throw new StoreHttpError(404, `Application ${appId} not found`, 'ERR_APP_NOT_FOUND');
  }

  const existing = db.job_applications[idx]!;
  const portal = input.actor_portal || 'employer';
  const claim: PortalSessionClaim = {
    portal,
    userId:
      portal === 'admin'
        ? DEMO_USERS.admin.id
        : portal === 'candidate'
          ? DEMO_USERS.candidate.id
          : DEMO_USERS.employer.id,
    employerOrgId: input.actor_org_id,
    candidateId: input.actor_candidate_id,
  };

  const guardAction =
    portal === 'candidate' && input.next_stage === 'rejected'
      ? 'withdraw_candidate'
      : 'advance_employer_stage';

  const auth = authorizeApplicationAccess(
    claim,
    { candidateId: existing.candidate_id, employerOrgId: existing.employer_org_id },
    guardAction,
  );

  const now = new Date().toISOString();

  if (!auth.allowed) {
    db.admin_activity_logs.unshift({
      id: `aal-block-${Date.now()}`,
      action: 'tenant_violation_blocked',
      resource: 'portalRouterGuard',
      detail: `Blocked HTTP 403 on ${appId}: ${auth.reason} (claimed portal=${portal}, org=${input.actor_org_id || 'none'})`,
      created_at: now,
    });
    throw new StoreHttpError(403, auth.reason || 'Forbidden by tenant isolation guard', 'ERR_FORBIDDEN_TENANT');
  }

  const domainRecord: JobApplicationRecord = {
    applicationId: existing.application_id || existing.id,
    jobId: existing.job_id,
    candidateId: existing.candidate_id,
    employerOrgId: existing.employer_org_id,
    stage: existing.stage as ApplicationStage,
    auditLog: existing.audit_log || [],
  };

  let updatedDomain: JobApplicationRecord;
  try {
    updatedDomain = transitionApplicationStage(domainRecord, input.next_stage, claim, now, input.note);
  } catch (err: any) {
    throw new StoreHttpError(409, err?.message || 'Invalid application stage transition', 'ERR_INVALID_TRANSITION');
  }

  const updatedRow = {
    ...existing,
    stage: updatedDomain.stage,
    status: STAGE_TO_PORTAL_STATUS[updatedDomain.stage] || existing.status,
    updated_at: now,
    audit_log: updatedDomain.auditLog,
  };
  db.job_applications[idx] = updatedRow;

  db.admin_activity_logs.unshift({
    id: `aal-stage-${Date.now()}`,
    action: 'pipeline_stage_updated',
    resource: 'job_applications',
    detail: `Application ${appId} (${existing.candidate_name}) transitioned ${existing.stage} -> ${updatedDomain.stage} by ${portal}.`,
    created_at: now,
  });

  return updatedRow;
}

export function getAdminOverview() {
  const db = getKbDb();
  const companyMap = new Map(db.companies.map((c) => [c.id, c.company_name]));
  const jobs = db.company_jobs
    .filter((j) => !j.deleted_at)
    .map((j) => ({
      ...j,
      company_name: companyMap.get(j.company_id) || j.company_id,
    }));

  const appRecords: JobApplicationRecord[] = db.job_applications.map((a) => ({
    applicationId: a.application_id || a.id,
    jobId: a.job_id,
    candidateId: a.candidate_id,
    employerOrgId: a.employer_org_id,
    stage: a.stage as ApplicationStage,
    auditLog: a.audit_log || [],
  }));

  return {
    companies: db.companies,
    jobs,
    metrics: aggregatePipelineMetrics(appRecords),
    audit_logs: db.admin_activity_logs.slice(0, 25),
  };
}

export function moderateCompanyJob(jobId: string, decision: 'published' | 'rejected') {
  const db = getKbDb();
  const job = db.company_jobs.find((j) => j.id === jobId);
  if (!job) {
    throw new StoreHttpError(404, `Job requisition ${jobId} not found`, 'ERR_JOB_NOT_FOUND');
  }
  const now = new Date().toISOString();
  job.status = decision;
  job.updated_at = now;

  // Sync approved job into candidate-facing job_postings list when published
  if (decision === 'published') {
    const existingPosting = db.job_postings.find((p) => p.id === job.id || p.job_title === job.title);
    if (!existingPosting) {
      db.job_postings.unshift({
        id: job.id,
        company_id: job.company_id,
        job_title: job.title,
        job_description: job.description || 'Admin-approved cross-border opportunity.',
        industry: job.industry,
        job_type: job.job_type,
        prefecture: job.prefecture,
        city: job.city,
        salary_min: job.salary_min,
        salary_max: job.salary_max,
        salary_start: job.salary_min,
        salary_end: job.salary_max,
        japanese_level: job.min_jlpt || 'N3',
        recommended: true,
        status: 'active',
        created_at: now,
      });
    } else {
      existingPosting.status = 'active';
    }
  }

  db.admin_activity_logs.unshift({
    id: `aal-mod-${Date.now()}`,
    action: 'job_moderated',
    resource: 'company_jobs',
    detail: `Admin set requisition "${job.title}" (${job.id}) status = "${decision}".`,
    created_at: now,
  });

  return job;
}
