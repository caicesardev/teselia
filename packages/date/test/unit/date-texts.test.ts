import { describe, expect, it } from 'vitest'
import {
  EMPTY_TEXTS,
  dateOfTexts,
  isEmpty,
  isoValueOfTexts,
  normalizeDigits,
  restoreTexts,
  serializeTexts,
  textsOfIsoValue,
} from '../../src/core/date-texts'

describe('normalizeDigits', () => {
  it('keeps two digits for the day and the month, and four for the year', () => {
    expect(normalizeDigits('253', 'day').digits).toBe('25')
    expect(normalizeDigits('123', 'month').digits).toBe('12')
    expect(normalizeDigits('19901', 'year').digits).toBe('1990')
  })

  it('converts full-width and Arabic-Indic digits', () => {
    expect(normalizeDigits('１９９０', 'year')).toEqual({ digits: '1990', rejectedCharacters: false })
    expect(normalizeDigits('٢٥', 'day')).toEqual({ digits: '25', rejectedCharacters: false })
    expect(normalizeDigits('۱۲', 'month')).toEqual({ digits: '12', rejectedCharacters: false })
  })

  it('drops letters and reports them', () => {
    expect(normalizeDigits('ene', 'month')).toEqual({ digits: '', rejectedCharacters: true })
    expect(normalizeDigits('2a5', 'day')).toEqual({ digits: '25', rejectedCharacters: true })
  })

  it('drops date separators without reporting them', () => {
    expect(normalizeDigits('25/', 'day')).toEqual({ digits: '25', rejectedCharacters: false })
    expect(normalizeDigits(' 2-5. ', 'day')).toEqual({ digits: '25', rejectedCharacters: false })
  })
})

describe('texts and dates', () => {
  it('reads a real date, padded or not', () => {
    expect(dateOfTexts({ day: '7', month: '3', year: '1990' })).toEqual({ year: 1990, month: 3, day: 7 })
    expect(isoValueOfTexts({ day: '7', month: '3', year: '1990' })).toBe('1990-03-07')
    expect(isoValueOfTexts({ day: '07', month: '03', year: '1990' })).toBe('1990-03-07')
  })

  it.each([
    ['empty', EMPTY_TEXTS],
    ['partial', { day: '25', month: '', year: '1990' }],
    ['impossible', { day: '31', month: '02', year: '2026' }],
    ['with a two-digit year', { day: '25', month: '12', year: '90' }],
    ['with a year that starts with zero', { day: '25', month: '12', year: '0090' }],
  ])('has no value when the date is %s', (_name, texts) => {
    expect(dateOfTexts(texts)).toBeNull()
    expect(isoValueOfTexts(texts)).toBe('')
  })

  it('splits an ISO value, and an impossible one leaves the fields empty', () => {
    expect(textsOfIsoValue('1990-03-07')).toEqual({ day: '07', month: '03', year: '1990' })
    expect(textsOfIsoValue('2026-02-31')).toBe(EMPTY_TEXTS)
    expect(textsOfIsoValue(null)).toBe(EMPTY_TEXTS)
  })

  it('is empty only when the three texts are', () => {
    expect(isEmpty(EMPTY_TEXTS)).toBe(true)
    for (const field of ['day', 'month', 'year']) expect(isEmpty({ ...EMPTY_TEXTS, [field]: '1' })).toBe(false)
  })
})

describe('saved form state', () => {
  it.each([
    { day: '25', month: '12', year: '1990' },
    { day: '7', month: '', year: '19' },
    { day: '', month: '3', year: '' },
    EMPTY_TEXTS,
  ])('brings back %o', (texts) => {
    expect(restoreTexts(serializeTexts(texts))).toEqual(texts)
  })

  it('cleans up anything unexpected', () => {
    expect(restoreTexts('not a date')).toEqual(EMPTY_TEXTS)
    expect(restoreTexts('19901-123-x')).toEqual({ day: '', month: '12', year: '1990' })
  })
})
