import type { ProfileData } from '../types'

export interface ProfileFormState {
  age: string
  gender: string
  state: string
  occupation: string
  annual_income: string
  owns_land: string // '', 'yes', 'no'
}

export const emptyForm: ProfileFormState = { age: '', gender: '', state: '', occupation: '', annual_income: '', owns_land: '' }

export function formFromProfile(p: Partial<ProfileData> | null | undefined): ProfileFormState {
  if (!p) return { ...emptyForm }
  return {
    age: p.age != null ? String(p.age) : '',
    gender: p.gender ?? '',
    state: p.state ?? '',
    occupation: p.occupation ?? '',
    annual_income: p.annual_income != null ? String(p.annual_income) : '',
    owns_land: p.owns_land == null ? '' : p.owns_land ? 'yes' : 'no',
  }
}

export type FormErrors = Partial<Record<keyof ProfileFormState, string>>

/** Returns an error key (an i18n key) per invalid field. */
export function validateForm(f: ProfileFormState): FormErrors {
  const errors: FormErrors = {}
  if (f.age.trim() !== '') {
    const n = Number(f.age)
    if (!Number.isInteger(n) || n < 0 || n > 120) errors.age = 'err_age'
  }
  if (f.annual_income.trim() !== '') {
    const n = Number(f.annual_income)
    if (!Number.isInteger(n) || n < 0 || n > 1_000_000_000) errors.annual_income = 'err_income'
  }
  return errors
}

export function toProfile(f: ProfileFormState): ProfileData {
  return {
    age: f.age.trim() === '' ? null : Number(f.age),
    gender: f.gender || null,
    state: f.state || null,
    occupation: f.occupation || null,
    annual_income: f.annual_income.trim() === '' ? null : Number(f.annual_income),
    owns_land: f.owns_land === '' ? null : f.owns_land === 'yes',
  }
}
