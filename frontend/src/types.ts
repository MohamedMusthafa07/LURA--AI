export type Lang = 'en' | 'ta'

export interface Rule {
  field: string
  op: string
  value: unknown
  label: string
}

export interface Scheme {
  id: string
  name: string
  description: string
  category: string
  level: 'Central' | 'State'
  state: string | null
  eligibility: string[]
  benefits: string[]
  documents: string[]
  how_to_apply: string[]
  official_url: string
  source: string
  last_verified: string | null
  verification_status: string
  keywords: string[]
  rules: Rule[]
  manual_checks: string[]
}

export interface ProfileData {
  age: number | null
  gender: string | null
  state: string | null
  occupation: string | null
  annual_income: number | null
  owns_land: boolean | null
}

export type EligibilityResultCode = 'likely_eligible' | 'likely_not_eligible' | 'insufficient_information'

export interface EligibilityCheck {
  field: string
  op: string
  expected: unknown
  actual: unknown
  label: string
  status: 'met' | 'not_met' | 'unknown'
}

export interface EligibilityResponse {
  scheme_id: string
  scheme_name: string
  result: EligibilityResultCode
  checks: EligibilityCheck[]
  manual_checks: string[]
  has_rules: boolean
}

export interface ChatSource { id: string; name: string; official_url: string }
export interface ChatNotice { code: string; message: string }
export interface ChatResponse { reply: string; language: Lang; mode: 'gemini' | 'local'; notice: ChatNotice | null; sources: ChatSource[] }

export type TrackingStatus = 'planning' | 'preparing' | 'submitted' | 'review' | 'approved' | 'rejected'
export const TRACKING_STATUSES: TrackingStatus[] = ['planning', 'preparing', 'submitted', 'review', 'approved', 'rejected']

export interface TrackingRow {
  id: string
  scheme_id: string
  status: TrackingStatus
  notes: string | null
  created_at: string
  updated_at: string
}

export interface ProfileRow extends ProfileData {
  id: string
  full_name: string | null
}
