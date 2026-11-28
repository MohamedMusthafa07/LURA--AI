import { describe, expect, it } from 'vitest'
import { en, ta, translate } from './i18n'

describe('i18n', () => {
  it('has a Tamil string for every English key and no extras', () => {
    expect(Object.keys(ta).sort()).toEqual(Object.keys(en).sort())
  })
  it('has no empty translations', () => {
    for (const [k, v] of Object.entries(ta)) expect(v.trim(), k).not.toBe('')
  })
  it('translates by language', () => {
    expect(translate('en', 'login')).toBe('Log in')
    expect(translate('ta', 'login')).toBe('உள்நுழை')
  })
})
