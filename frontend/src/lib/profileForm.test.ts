import { describe, expect, it } from 'vitest'
import { emptyForm, formFromProfile, toProfile, validateForm } from './profileForm'

describe('profile form helpers', () => {
  it('accepts an empty form (all fields optional)', () => {
    expect(validateForm(emptyForm)).toEqual({})
    expect(toProfile(emptyForm)).toEqual({ age: null, gender: null, state: null, occupation: null, annual_income: null, owns_land: null })
  })
  it('rejects invalid age and income', () => {
    expect(validateForm({ ...emptyForm, age: '-1' }).age).toBe('err_age')
    expect(validateForm({ ...emptyForm, age: '121' }).age).toBe('err_age')
    expect(validateForm({ ...emptyForm, age: '12.5' }).age).toBe('err_age')
    expect(validateForm({ ...emptyForm, age: 'abc' }).age).toBe('err_age')
    expect(validateForm({ ...emptyForm, annual_income: '-5' }).annual_income).toBe('err_income')
  })
  it('converts to API shape and back', () => {
    const f = { age: '30', gender: 'female', state: 'Tamil Nadu', occupation: 'student', annual_income: '90000', owns_land: 'no' }
    const p = toProfile(f)
    expect(p).toEqual({ age: 30, gender: 'female', state: 'Tamil Nadu', occupation: 'student', annual_income: 90000, owns_land: false })
    expect(formFromProfile(p)).toEqual(f)
  })
})
