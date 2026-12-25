import { describe, expect, it } from 'vitest'
import type { Reading } from '../../src/core/read-amount'
import { type AmountValidityInput, findProblem } from '../../src/core/validation'

const amountOf = (amount: string): Reading => ({ kind: 'amount', amount, interpreted: false })

function problemOf(input: Partial<AmountValidityInput>) {
  return findProblem({
    reading: amountOf('12.00'),
    decimals: 2,
    required: false,
    min: '',
    max: '',
    hasCustomError: false,
    ...input,
  })
}

describe('findProblem', () => {
  it('finds nothing in an amount without rules', () => {
    expect(problemOf({})).toBeNull()
  })

  it('puts a custom error before anything else', () => {
    expect(problemOf({ hasCustomError: true, reading: { kind: 'empty' }, required: true })).toEqual({
      kind: 'custom',
      flag: 'customError',
    })
  })

  it('accepts an empty field unless it is required', () => {
    expect(problemOf({ reading: { kind: 'empty' } })).toBeNull()
    expect(problemOf({ reading: { kind: 'empty' }, required: true })?.flag).toBe('valueMissing')
  })

  it.each(['negative', 'ambiguous', 'too-many-decimals', 'unreadable'] as const)(
    'reports a text that is %s as bad input',
    (problem) => {
      expect(problemOf({ reading: { kind: 'problem', problem } })).toEqual({ kind: problem, flag: 'badInput' })
    },
  )

  it('includes both limits', () => {
    expect(problemOf({ min: '12', max: '12' })).toBeNull()
  })

  it('compares amounts as numbers, not as text', () => {
    expect(problemOf({ reading: amountOf('9.00'), min: '10' })).toMatchObject({ flag: 'rangeUnderflow', limit: '10' })
    expect(problemOf({ reading: amountOf('100.00'), max: '20' })).toMatchObject({ flag: 'rangeOverflow', limit: '20' })
  })

  it('gives the limit of the page for an amount that is too large, or the largest exact one', () => {
    const reading: Reading = { kind: 'problem', problem: 'too-large' }

    expect(problemOf({ reading, max: '500' })).toMatchObject({ flag: 'rangeOverflow', limit: '500' })
    expect(problemOf({ reading })).toMatchObject({ limit: '9999999999999.99' })
    expect(problemOf({ reading, decimals: 0 })).toMatchObject({ limit: '999999999999999' })
  })
})
