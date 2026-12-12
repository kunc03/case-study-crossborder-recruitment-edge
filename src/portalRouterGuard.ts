import type { JobApplicationRecord, PortalSessionClaim } from './types.ts'

export interface TenantGuardResult {
  allowed: boolean
  reason?: string
}

/**
 * Enforces strict multi-portal tenant isolation at the Edge API layer:
 * - Candidate portal users can access only their own application records.
 * - Employer portal users can access only applications belonging to their employerOrgId.
 * - Admin portal users have full cross-tenant read/moderation visibility.
 */
export function authorizeApplicationAccess(
  claim: PortalSessionClaim,
  application: Pick<JobApplicationRecord, 'candidateId' | 'employerOrgId'>,
  action: 'read' | 'advance_employer_stage' | 'withdraw_candidate',
): TenantGuardResult {
  if (claim.portal === 'admin') {
    return { allowed: true }
  }

  if (claim.portal === 'candidate') {
    if (!claim.candidateId || claim.candidateId !== application.candidateId) {
      return {
        allowed: false,
        reason: 'Candidate claim does not own target application',
      }
    }
    if (action === 'advance_employer_stage') {
      return {
        allowed: false,
        reason: 'Candidate portal cannot advance employer hiring stages',
      }
    }
    return { allowed: true }
  }

  if (claim.portal === 'employer') {
    if (!claim.employerOrgId || claim.employerOrgId !== application.employerOrgId) {
      return {
        allowed: false,
        reason: 'Employer claim cannot access another organization application',
      }
    }
    if (action === 'withdraw_candidate') {
      return {
        allowed: false,
        reason: 'Employer portal cannot perform candidate withdrawal',
      }
    }
    return { allowed: true }
  }

  return { allowed: false, reason: 'Unsupported portal claim' }
}
