import { describe, expect, it } from 'vitest'
import { cleanForSpeech } from './voice'

describe('cleanForSpeech', () => {
  it('removes links and markdown symbols', () => {
    expect(cleanForSpeech('See **PM-KISAN** at https://pmkisan.gov.in now')).toBe('See PM-KISAN at now')
  })
  it('turns line breaks into pauses', () => {
    expect(cleanForSpeech('Benefit: Rs 6,000.\nHow to apply: online')).toBe('Benefit: Rs 6,000. How to apply: online')
  })
})
