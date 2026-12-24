import { describe, expect, it } from 'vitest'
import { formatList, formatLongDate } from '../../src/core/localized-text'

describe('formatLongDate', () => {
  const date = { year: 1990, month: 1, day: 1 }

  it('writes the same day in every time zone, in the language', () => {
    expect(formatLongDate(date, 'en-US')).toBe('January 1, 1990')
    expect(formatLongDate(date, 'es')).toBe('1 de enero de 1990')
  })

  it('stays in the Gregorian calendar where the language uses another one', () => {
    expect(formatLongDate(date, 'th-TH-u-nu-latn')).toContain('1990')
  })
})

describe('formatList', () => {
  it('joins names as the language does', () => {
    expect(formatList(['month'], 'en')).toBe('month')
    expect(formatList(['month', 'year'], 'en')).toBe('month and year')
    expect(formatList(['mes', 'año'], 'es')).toBe('mes y año')
  })
})
