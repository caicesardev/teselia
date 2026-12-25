import { describe, expect, it } from 'vitest'
import { decimalsOfCurrency, parseCurrency, parseDecimals } from '../../src/core/currency'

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

describe('parseDecimals', () => {
  it.each([0, 4])('takes %s, also as a text', (decimals) => {
    expect(parseDecimals(decimals)).toBe(decimals)
    expect(parseDecimals(String(decimals))).toBe(decimals)
  })

  it.each([5, -1, 1.5, Number.NaN, undefined, null, '', ' ', '2 decimals'])('ignores %j', (decimals) => {
    expect(parseDecimals(decimals)).toBeUndefined()
  })
})
