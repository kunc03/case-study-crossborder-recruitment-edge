import { authorizeApplicationAccess } from './portalRouterGuard.ts'
import type {
  ApplicationStage,
  JobApplicationRecord,
  PortalSessionClaim,
  RecruitmentLocale,
} from './types.ts'

const ALLOWED_TRANSITIONS: Record<ApplicationStage, readonly ApplicationStage[]> = {
  draft: ['submitted'],
  submitted: ['screening', 'rejected', 'withdrawn'],
  screening: ['interview', 'rejected', 'withdrawn'],
  interview: ['offer', 'rejected', 'withdrawn'],
  offer: ['placed', 'withdrawn', 'rejected'],
  placed: [],
  rejected: [],
  withdrawn: [],
}

const STAGE_LABELS: Record<ApplicationStage, Record<RecruitmentLocale, string>> = {
  draft: { en: 'Draft', ja: '下書き', id: 'Draf', ko: '초안', zh: '草稿' },
  submitted: { en: 'Submitted', ja: '応募済み', id: 'Terkirim', ko: '지원 완료', zh: '已提交' },
  screening: { en: 'Screening', ja: '書類選考中', id: 'Seleksi Berkas', ko: '서류 심사', zh: '简历筛选' },
  interview: { en: 'Interview', ja: '面接', id: 'Wawancara', ko: '면접', zh: '面试' },
  offer: { en: 'Offer Extended', ja: '内定提示', id: 'Penawaran Kerja', ko: '오퍼 제안', zh: '已发录用通知' },
  placed: { en: 'Placed', ja: '採用決定', id: 'Diterima', ko: '채용 확정', zh: '已入职' },
  rejected: { en: 'Not Selected', ja: '見送り', id: 'Belum Lolos', ko: '불합격', zh: '未录用' },
  withdrawn: { en: 'Withdrawn', ja: '辞退', id: 'Dibatalkan', ko: '지원 철회', zh: '已撤回' },
}

export function getLocalizedStageLabel(
  stage: ApplicationStage,
  locale: RecruitmentLocale,
): string {
  return STAGE_LABELS[stage][locale]
}

export function transitionApplicationStage(
  record: JobApplicationRecord,
  nextStage: ApplicationStage,
  actor: PortalSessionClaim,
  nowIso: string,
  note?: string,
): JobApplicationRecord {
  const actionType =
    nextStage === 'withdrawn' || nextStage === 'submitted'
      ? 'withdraw_candidate'
      : 'advance_employer_stage'

  const auth = authorizeApplicationAccess(actor, record, actionType)
  if (!auth.allowed) {
    throw new Error(auth.reason ?? 'Unauthorized stage transition')
  }

  const validNext = ALLOWED_TRANSITIONS[record.stage]
  if (!validNext.includes(nextStage)) {
    throw new Error(`Invalid pipeline transition from "${record.stage}" to "${nextStage}"`)
  }

  return {
    ...record,
    stage: nextStage,
    auditLog: [
      ...record.auditLog,
      {
        fromStage: record.stage,
        toStage: nextStage,
        actorPortal: actor.portal,
        actorUserId: actor.userId,
        timestampIso: nowIso,
        note,
      },
    ],
  }
}
