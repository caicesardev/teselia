import { describe, expect, it } from 'vitest'
import { decimalsOfCurrency, isDecimalCount, parseCurrency } from '../../src/core/currency'

describe('parseCurrency', () => {
  it.each([
    ['EUR', 'EUR'],
    [' usd ', 'USD'],
    ['€', undefined],
    ['EURO', undefined],
    ['', undefined],
    [undefined, undefined],
  ])('reads %j as %j', (code, expected) => {
    expect(parseCurrency(code)).toBe(expected)
  })
})

describe('decimalsOfCurrency', () => {
  it.each([
    ['EUR', 2],
    ['JPY', 0],
    ['KWD', 3],
    ['CLF', 4],
    ['HUF', 2],
    ['COP', 2],
    ['IQD', 3],
    [undefined, 2],
  ])('follows ISO 4217 for %s, whatever the browser says', (currency, decimals) => {
    expect(decimalsOfCurrency(currency)).toBe(decimals)
  })
})

describe('isDecimalCount', () => {
  it.each([
    [0, true],
    [4, true],
    [5, false],
    [-1, false],
    [1.5, false],
    [Number.NaN, false],
    [undefined, false],
  ])('says %s for %s', (decimals, expected) => {
    expect(isDecimalCount(decimals)).toBe(expected)
  })
})
