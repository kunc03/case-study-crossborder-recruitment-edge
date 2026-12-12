import type {
  ApplicationStage,
  JlptLevel,
  JobApplicationRecord,
  JobPostingSummary,
} from './types.ts'

const JLPT_RANK: Record<JlptLevel, number> = {
  NONE: 0,
  N5: 1,
  N4: 2,
  N3: 3,
  N2: 4,
  N1: 5,
}

export interface JobSearchCriteria {
  candidateJlpt: JlptLevel
  prefecture?: string
  minSalaryYen?: number
  requireVisaSponsorship?: boolean
}

export function filterMatchingJobs(
  jobs: readonly JobPostingSummary[],
  criteria: JobSearchCriteria,
): JobPostingSummary[] {
  const candidateRank = JLPT_RANK[criteria.candidateJlpt]

  return jobs.filter((job) => {
    if (!job.isPublished) return false
    if (candidateRank < JLPT_RANK[job.minJlpt]) return false
    if (criteria.prefecture && job.prefecture !== criteria.prefecture) return false
    if (
      criteria.minSalaryYen !== undefined &&
      job.monthlySalaryYen < criteria.minSalaryYen
    ) {
      return false
    }
    if (criteria.requireVisaSponsorship && !job.visaSponsored) return false
    return true
  })
}

export interface PipelineStageMetrics {
  totalApplications: number
  byStage: Record<ApplicationStage, number>
  placementRatePct: number
}

export function aggregatePipelineMetrics(
  applications: readonly JobApplicationRecord[],
): PipelineStageMetrics {
  const byStage: Record<ApplicationStage, number> = {
    draft: 0,
    submitted: 0,
    screening: 0,
    interview: 0,
    offer: 0,
    placed: 0,
    rejected: 0,
    withdrawn: 0,
  }

  for (const app of applications) {
    byStage[app.stage] += 1
  }

  const submittedOrBeyond = applications.length - byStage.draft
  const placementRatePct =
    submittedOrBeyond === 0
      ? 0
      : Math.round((byStage.placed / submittedOrBeyond) * 1000) / 10

  return {
    totalApplications: applications.length,
    byStage,
    placementRatePct,
  }
}
