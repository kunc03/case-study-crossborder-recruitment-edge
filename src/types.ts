export type PortalKind = 'candidate' | 'employer' | 'admin'

export type RecruitmentLocale = 'en' | 'ja' | 'id' | 'ko' | 'zh'

export type JlptLevel = 'N1' | 'N2' | 'N3' | 'N4' | 'N5' | 'NONE'

export type ApplicationStage =
  | 'draft'
  | 'submitted'
  | 'screening'
  | 'interview'
  | 'offer'
  | 'placed'
  | 'rejected'
  | 'withdrawn'

export interface PortalSessionClaim {
  userId: string
  portal: PortalKind
  candidateId?: string
  employerOrgId?: string
}

export interface JobPostingSummary {
  jobId: string
  employerOrgId: string
  prefecture: string
  minJlpt: JlptLevel
  monthlySalaryYen: number
  visaSponsored: boolean
  isPublished: boolean
  titles: Record<RecruitmentLocale, string>
}

export interface ApplicationAuditEntry {
  fromStage: ApplicationStage | null
  toStage: ApplicationStage
  actorPortal: PortalKind
  actorUserId: string
  timestampIso: string
  note?: string
}

export interface JobApplicationRecord {
  applicationId: string
  jobId: string
  employerOrgId: string
  candidateId: string
  stage: ApplicationStage
  auditLog: ApplicationAuditEntry[]
}
