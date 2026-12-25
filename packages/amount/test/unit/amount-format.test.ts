import { describe, expect, it } from 'vitest'
import { currencyName, formatAmount, formatWithCurrency, symbolOf } from '../../src/core/amount-format'
import { formatOf } from '../support/format'

describe('formatAmount', () => {
  it.each([
    ['1234567.50', 'es', 'EUR', '1.234.567,50'],
    ['1234.50', 'es', 'EUR', '1234,50'],
    ['1234.50', 'en', 'USD', '1,234.50'],
    ['1234567.50', 'fr', 'EUR', '1\u202f234\u202f567,50'],
    ['1234567.50', 'en-IN', 'INR', '12,34,567.50'],
    ['1234', 'ja', 'JPY', '1,234'],
    ['1234.500', 'en', 'KWD', '1,234.500'],
    ['1234.50', 'ar-EG', 'EGP', '1,234.50'],
    ['9999999999999.99', 'en', 'EUR', '9,999,999,999,999.99'],
    ['', 'en', 'EUR', ''],
  ])('writes %s in %s with %s as %s', (amount, locale, currency, expected) => {
    expect(formatAmount(amount, formatOf(locale, currency))).toBe(expected)
  })

  it('never hides decimals that do not fit in the currency', () => {
    expect(formatAmount('12.50', formatOf('en', 'JPY'))).toBe('12.50')
    expect(formatAmount('12.345', formatOf('en', 'EUR'))).toBe('12.345')
  })
})

describe('formatWithCurrency', () => {
  it('writes the symbol for limits and the name for screen readers', () => {
    const format = formatOf('en', 'USD')

    expect(formatWithCurrency('1234.50', format, 'symbol')).toBe('$1,234.50')
    expect(formatWithCurrency('1234.50', format, 'name')).toBe('1,234.50 US dollars')
  })
})

describe('symbolOf', () => {
  it.each([
    ['EUR', 'es', '€', 'after'],
    ['EUR', 'nl', '€', 'before'],
    ['USD', 'en', '$', 'before'],
    ['USD', 'es', 'US$', 'after'],
    ['CHF', 'de-CH', 'CHF', 'before'],
    ['EUR', 'ar', '€', 'after'],
    ['ILS', 'he', '₪', 'after'],
  ])('%s in %s is %s, %s the amount', (currency, locale, text, position) => {
    expect(symbolOf(currency, locale)).toEqual({ text, position })
  })
})

describe('currencyName', () => {
  it('is written in the page language', () => {
    expect(currencyName('GBP', 'es')).toBe('libra esterlina')
    expect(currencyName('XYZ', 'en')).toBe('XYZ')
  })
})
