import { formatList } from '@teselia/shared'
import { describe, expect, it } from 'vitest'

describe('formatList', () => {
  it('joins names as the language does', () => {
    expect(formatList(['month'], 'en')).toBe('month')
    expect(formatList(['month', 'year'], 'en')).toBe('month and year')
    expect(formatList(['mes', 'año'], 'es')).toBe('mes y año')
  })
})
