import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { authorizeApplicationAccess } from '../src/portalRouterGuard.ts'
import {
  getLocalizedStageLabel,
  transitionApplicationStage,
} from '../src/applicationPipeline.ts'
import {
  aggregatePipelineMetrics,
  filterMatchingJobs,
} from '../src/matchingFilterEngine.ts'
import type { JobApplicationRecord, JobPostingSummary } from '../src/types.ts'

describe('portalRouterGuard & applicationPipeline', () => {
  const baseApp: JobApplicationRecord = {
    applicationId: 'app-1',
    jobId: 'job-1',
    employerOrgId: 'org-alpha',
    candidateId: 'cand-10',
    stage: 'submitted',
    auditLog: [],
  }

  it('prevents cross-tenant reads and candidate tampering of hiring stages', () => {
    const otherEmployer = { userId: 'u2', portal: 'employer' as const, employerOrgId: 'org-beta' }
    assert.equal(authorizeApplicationAccess(otherEmployer, baseApp, 'read').allowed, false)

    const candidate = { userId: 'u1', portal: 'candidate' as const, candidateId: 'cand-10' }
    assert.throws(
      () => transitionApplicationStage(baseApp, 'offer', candidate, '2026-06-01T00:00:00Z'),
      /Candidate portal cannot advance employer hiring stages/,
    )
  })

  it('advances pipeline with audit log and resolves 5-locale stage names', () => {
    const employer = { userId: 'emp-1', portal: 'employer' as const, employerOrgId: 'org-alpha' }
    const screened = transitionApplicationStage(
      baseApp,
      'screening',
      employer,
      '2026-06-01T09:00:00Z',
    )
    const interviewed = transitionApplicationStage(
      screened,
      'interview',
      employer,
      '2026-06-02T09:00:00Z',
    )

    assert.equal(interviewed.stage, 'interview')
    assert.equal(interviewed.auditLog.length, 2)
    assert.equal(getLocalizedStageLabel('interview', 'ja'), '面接')
    assert.equal(getLocalizedStageLabel('offer', 'id'), 'Penawaran Kerja')
  })
})

describe('matchingFilterEngine', () => {
  it('filters jobs by JLPT proficiency rank, prefecture, visa sponsorship & computes funnel stats', () => {
    const jobs: JobPostingSummary[] = [
      {
        jobId: 'j1',
        employerOrgId: 'org-1',
        prefecture: 'Aichi',
        minJlpt: 'N3',
        monthlySalaryYen: 260_000,
        visaSponsored: true,
        isPublished: true,
        titles: {
          en: 'Frontend Engineer',
          ja: 'フロントエンドエンジニア',
          id: 'Frontend Engineer',
          ko: '프론트엔드 엔지니어',
          zh: '前端工程师',
        },
      },
      {
        jobId: 'j2',
        employerOrgId: 'org-2',
        prefecture: 'Tokyo',
        minJlpt: 'N1',
        monthlySalaryYen: 340_000,
        visaSponsored: true,
        isPublished: true,
        titles: {
          en: 'Tech Lead',
          ja: 'テックリード',
          id: 'Tech Lead',
          ko: '테크 리드',
          zh: '技术负责人',
        },
      },
    ]

    const matches = filterMatchingJobs(jobs, {
      candidateJlpt: 'N2',
      prefecture: 'Aichi',
      requireVisaSponsorship: true,
    })
    assert.deepEqual(
      matches.map((j) => j.jobId),
      ['j1'],
    )

    const stats = aggregatePipelineMetrics([
      {
        applicationId: 'a1',
        jobId: 'j1',
        employerOrgId: 'org-1',
        candidateId: 'c1',
        stage: 'placed',
        auditLog: [],
      },
      {
        applicationId: 'a2',
        jobId: 'j1',
        employerOrgId: 'org-1',
        candidateId: 'c2',
        stage: 'screening',
        auditLog: [],
      },
    ])
    assert.equal(stats.totalApplications, 2)
    assert.equal(stats.placementRatePct, 50)
  })
})
