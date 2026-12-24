import { describe, expect, it } from 'vitest'
import {
  compareDates,
  daysInMonth,
  formatIsoDate,
  isLeapYear,
  isMonth,
  isRealDate,
  isYear,
  parseIsoDate,
} from '../../src/core/calendar-date'

describe('isLeapYear', () => {
  it.each([
    [1900, false],
    [2000, true],
    [2024, true],
    [2026, false],
    [2100, false],
  ])('%i → %s', (year, leap) => {
    expect(isLeapYear(year)).toBe(leap)
  })
})

describe('daysInMonth', () => {
  it('knows the length of every month', () => {
    const lengths = Array.from({ length: 12 }, (_, index) => daysInMonth(index + 1, 2026))

    expect(lengths).toEqual([31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31])
  })

  it('gives February 29 days in a leap year', () => {
    expect(daysInMonth(2, 2024)).toBe(29)
  })

  it('allows 31 days while the month is unknown', () => {
    expect(daysInMonth(Number.NaN, 2026)).toBe(31)
  })
})

describe('isMonth and isYear', () => {
  it('accepts months from 1 to 12', () => {
    expect([0, 1, 12, 13, 1.5, Number.NaN].map(isMonth)).toEqual([false, true, true, false, false, false])
  })

  it('accepts only years with four digits', () => {
    expect([90, 999, 1000, 9999, 10000, Number.NaN].map(isYear)).toEqual([false, false, true, true, false, false])
  })
})

describe('isRealDate', () => {
  it.each([
    ['29 February 1900', { year: 1900, month: 2, day: 29 }, false],
    ['29 February 2000', { year: 2000, month: 2, day: 29 }, true],
    ['29 February 2024', { year: 2024, month: 2, day: 29 }, true],
    ['29 February 2026', { year: 2026, month: 2, day: 29 }, false],
    ['31 April 2026', { year: 2026, month: 4, day: 31 }, false],
    ['day 0', { year: 2026, month: 4, day: 0 }, false],
    ['month 13', { year: 2026, month: 13, day: 1 }, false],
    ['a two-digit year', { year: 90, month: 12, day: 25 }, false],
  ])('%s', (_name, date, real) => {
    expect(isRealDate(date)).toBe(real)
  })
})

describe('parseIsoDate', () => {
  it('reads a real ISO date', () => {
    expect(parseIsoDate('1990-12-25')).toEqual({ year: 1990, month: 12, day: 25 })
    expect(parseIsoDate(' 2024-02-29 ')).toEqual({ year: 2024, month: 2, day: 29 })
  })

  it.each(['', null, undefined, '2026-02-31', '1990-13-01', '0090-12-25', '1990-1-5', '25/12/1990', '1990-12-25T00:00'])(
    'rejects %o',
    (text) => {
      expect(parseIsoDate(text)).toBeNull()
    },
  )
})

describe('formatIsoDate', () => {
  it('pads the month and the day', () => {
    expect(formatIsoDate({ year: 1990, month: 3, day: 7 })).toBe('1990-03-07')
  })

  it('round-trips with parseIsoDate', () => {
    expect(formatIsoDate(parseIsoDate('2024-02-29') as never)).toBe('2024-02-29')
  })
})

describe('compareDates', () => {
  const date = { year: 2026, month: 6, day: 15 }

  it('orders by year, then month, then day', () => {
    expect(compareDates(date, { year: 2025, month: 12, day: 31 })).toBeGreaterThan(0)
    expect(compareDates(date, { year: 2026, month: 7, day: 1 })).toBeLessThan(0)
    expect(compareDates(date, { year: 2026, month: 6, day: 14 })).toBeGreaterThan(0)
    expect(compareDates(date, { ...date })).toBe(0)
  })
})
