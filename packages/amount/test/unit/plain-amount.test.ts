import { describe, expect, it } from 'vitest'
import { decimalsOf, largestExactAmount, parsePlainAmount, withDecimals } from '../../src/core/plain-amount'

describe('parsePlainAmount', () => {
  it.each([
    ['1234.50', '1234.50'],
    ['12', '12'],
    [12.5, '12.5'],
    [0, '0'],
    ['0012', '12'],
    [' 12 ', '12'],
    ['1,234.50', ''],
    ['-5', ''],
    ['1e5', ''],
    ['.5', ''],
    ['12.', ''],
    ['abc', ''],
    [null, ''],
    [undefined, ''],
  ])('reads %j as %j', (value, expected) => {
    expect(parsePlainAmount(value)).toBe(expected)
  })
})

describe('decimals', () => {
  it('counts the ones that matter', () => {
    expect([decimalsOf('12'), decimalsOf('12.50'), decimalsOf('12.00'), decimalsOf('12.345')]).toEqual([0, 1, 0, 3])
  })

  it('are padded or dropped only when the amount stays the same', () => {
    expect(withDecimals('12.5', 2)).toBe('12.50')
    expect(withDecimals('12.00', 0)).toBe('12')
    expect(withDecimals('12', 3)).toBe('12.000')
  })
})

describe('largestExactAmount', () => {
  it('has 15 digits', () => {
    expect(largestExactAmount(2)).toBe('9999999999999.99')
    expect(largestExactAmount(0)).toBe('999999999999999')
  })
})
