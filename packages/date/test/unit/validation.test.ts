import { describe, expect, it } from 'vitest'
import { EMPTY_TEXTS } from '../../src/core/date-texts'
import { type DateValidityInput, findProblem } from '../../src/core/validation'

const ALL = ['day', 'month', 'year']

function problemOf(day: string, month: string, year: string, options: Partial<DateValidityInput> = {}) {
  return findProblem({ texts: { day, month, year }, required: false, min: null, max: null, hasCustomError: false, ...options })
}

describe('findProblem', () => {
  it('accepts a real date, and an empty one that is not required', () => {
    expect(problemOf('29', '2', '2024')).toBeNull()
    expect(problemOf('', '', '')).toBeNull()
  })

  it('reports an empty required date on all the fields', () => {
    expect(problemOf('', '', '', { required: true })).toEqual({ kind: 'required', flag: 'valueMissing', fields: ALL })
  })

  it('reports only the empty fields of a partial date, before any other problem', () => {
    expect(problemOf('99', '', '')).toEqual({ kind: 'missing', flag: 'badInput', fields: ['month', 'year'] })
    expect(problemOf('', '13', '90')).toMatchObject({ kind: 'missing', fields: ['day'] })
  })

  it.each(['0', '00', '13', '99'])('reports the month %s before the year and the day', (month) => {
    expect(problemOf('99', month, '90')).toEqual({ kind: 'month-range', flag: 'badInput', fields: ['month'] })
  })

  it.each(['90', '199', '0090'])('reports the year %s before the day', (year) => {
    expect(problemOf('99', '12', year)).toEqual({ kind: 'year-digits', flag: 'badInput', fields: ['year'] })
  })

  it.each([
    ['31', '2', '2026', 28],
    ['30', '2', '2024', 29],
    ['31', '4', '2026', 30],
    ['32', '1', '2026', 31],
    ['0', '1', '2026', 31],
  ])('reports the day of %s/%s/%s, with the last one of that month', (day, month, year, lastDay) => {
    expect(problemOf(day, month, year)).toEqual({ kind: 'day-range', flag: 'badInput', fields: ['day'], lastDay })
  })

  it('includes min and max in the accepted range', () => {
    const range = { min: { year: 2026, month: 1, day: 10 }, max: { year: 2026, month: 1, day: 20 } }

    expect(problemOf('9', '1', '2026', range)).toEqual({ kind: 'before-min', flag: 'rangeUnderflow', fields: ALL })
    expect(problemOf('10', '1', '2026', range)).toBeNull()
    expect(problemOf('20', '1', '2026', range)).toBeNull()
    expect(problemOf('21', '1', '2026', range)).toEqual({ kind: 'after-max', flag: 'rangeOverflow', fields: ALL })
  })

  it('puts a custom error before the rest', () => {
    const problem = findProblem({ texts: EMPTY_TEXTS, required: true, min: null, max: null, hasCustomError: true })

    expect(problem).toEqual({ kind: 'custom', flag: 'customError', fields: ALL })
  })
})
