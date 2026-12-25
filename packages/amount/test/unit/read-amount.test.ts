import { describe, expect, it } from 'vitest'
import { readAmount } from '../../src/core/read-amount'
import { formatOf } from '../support/format'

function read(text: string, locale = 'en', currency = 'EUR', decimals?: number): string {
  const reading = readAmount(text, formatOf(locale, currency, decimals))
  if (reading.kind === 'amount') return reading.amount
  return reading.kind === 'problem' ? reading.problem : 'empty'
}

function isInterpreted(text: string, locale: string): boolean {
  const reading = readAmount(text, formatOf(locale))
  return reading.kind === 'amount' && reading.interpreted
}

describe('one separator', () => {
  it.each([
    ['1234', 'es', '1234.00'],
    ['12.50', 'es', '12.50'],
    ['12,50', 'es', '12.50'],
    ['12,50', 'en', '12.50'],
    ['12.5', 'en', '12.50'],
    ['1234.5', 'es', '1234.50'],
    ['1.234', 'es', '1234.00'],
    ['1,234', 'en', '1234.00'],
    ['1,234', 'es', 'too-many-decimals'],
    ['1.234', 'en', 'too-many-decimals'],
    ['1.234', 'fr', 'ambiguous'],
    ['1,234', 'de-CH', 'ambiguous'],
    ['1.2345', 'es', 'too-many-decimals'],
    ['1234.567', 'es', 'too-many-decimals'],
    ['0.123', 'es', 'too-many-decimals'],
    ['012.345', 'es', 'too-many-decimals'],
    ['12.', 'es', '12.00'],
    ['.5', 'es', '0.50'],
    ['.500', 'es', 'too-many-decimals'],
    ['.', 'es', 'unreadable'],
  ])('%s in %s is %s', (text, locale, expected) => {
    expect(read(text, locale)).toBe(expected)
  })
})

describe('several separators', () => {
  it.each([
    ['1.234,50', '1234.50'],
    ['1,234.50', '1234.50'],
    ['1,234.5', '1234.50'],
    ['1.234.567', '1234567.00'],
    ['1,234,567', '1234567.00'],
    ['1,234,567.89', '1234567.89'],
    ['12,34,567.50', '1234567.50'],
    ['1,234.567', 'too-many-decimals'],
    ['1.23.4', 'unreadable'],
    ['1.2345,50', 'unreadable'],
    ['1,234.567.890', 'unreadable'],
    ['1,234,56', 'unreadable'],
    ['0,123,456', 'unreadable'],
    ['1..5', 'unreadable'],
  ])('%s is %s in any language', (text, expected) => {
    for (const locale of ['en', 'es', 'fr', 'de-CH', 'hi']) expect(read(text, locale), locale).toBe(expected)
  })
})

describe('spaces and apostrophes', () => {
  it.each([
    ['1 234,50', '1234.50'],
    ['1\u00a0234\u00a0567.5', '1234567.50'],
    ['1\u202f234', '1234.00'],
    ["1'234.50", '1234.50'],
    ['1\u2019234', '1234.00'],
    ['1 234.567', 'too-many-decimals'],
    ['12 50', 'unreadable'],
    ['1 2 3', 'unreadable'],
    ['  12  ', '12.00'],
  ])('only separate thousands: %j is %s', (text, expected) => {
    for (const locale of ['en', 'es', 'fr']) expect(read(text, locale), locale).toBe(expected)
  })
})

describe('currency', () => {
  it.each([
    ['€12.50', 'EUR', '12.50'],
    ['12,50 €', 'EUR', '12.50'],
    ['EUR 1 234,50', 'EUR', '1234.50'],
    ['12.50eur', 'EUR', '12.50'],
    ['US$12.50', 'USD', '12.50'],
    ['$12.50', 'USD', '12.50'],
    ['$12.50', 'EUR', 'unreadable'],
    ['12.50 USD', 'EUR', 'unreadable'],
    ['€', 'EUR', 'unreadable'],
    ['\uffe51,234', 'JPY', '1234'],
  ])('reads %s in %s as %s', (text, currency, expected) => {
    expect(read(text, 'en', currency)).toBe(expected)
  })

  it('understands symbols with points and direction marks', () => {
    const format = formatOf('ar-EG', 'EGP')
    const written = new Intl.NumberFormat('ar-EG', { style: 'currency', currency: 'EGP' }).format(1234.5)

    expect(readAmount(written, format)).toEqual({ kind: 'amount', amount: '1234.50', interpreted: true })
  })
})

describe('decimals of the currency', () => {
  it.each([
    ['1,234', 'en', 'JPY', '1234'],
    ['1.234', 'es', 'JPY', '1234'],
    ['1.234', 'en', 'JPY', 'too-many-decimals'],
    ['12.5', 'es', 'JPY', 'too-many-decimals'],
    ['1.234', 'en', 'KWD', '1.234'],
    ['1,234', 'en', 'KWD', 'ambiguous'],
    ['1,234', 'es', 'KWD', '1.234'],
    ['1.234', 'es', 'KWD', 'ambiguous'],
    ['1,234.5', 'en', 'KWD', '1234.500'],
    ['12.3456', 'en', 'CLF', '12.3456'],
  ])('%s in %s with %s is %s', (text, locale, currency, expected) => {
    expect(read(text, locale, currency)).toBe(expected)
  })

  it('can be fewer than those of the currency', () => {
    expect(read('12', 'en', 'EUR', 0)).toBe('12')
    expect(read('12.50', 'en', 'EUR', 0)).toBe('too-many-decimals')
  })
})

describe('what is not an amount', () => {
  it.each([
    ['', 'empty'],
    ['   ', 'empty'],
    ['-50', 'negative'],
    ['\u221250', 'negative'],
    ['-€50', 'negative'],
    ['€-50', 'negative'],
    ['-', 'unreadable'],
    ['-abc', 'unreadable'],
    ['1e5', 'unreadable'],
    ['12abc', 'unreadable'],
    ['12+5', 'unreadable'],
    ['10\u00b2', 'unreadable'],
    ['\u00bd', 'unreadable'],
    ['50-', 'unreadable'],
  ])('%j is %s', (text, expected) => {
    expect(read(text)).toBe(expected)
  })
})

describe('digits', () => {
  it('drops leading zeros', () => {
    expect(read('007')).toBe('7.00')
    expect(read('0')).toBe('0.00')
    expect(read('000,50')).toBe('0.50')
  })

  it('understands full-width and Arabic digits and separators', () => {
    expect(read('\uff11\uff12\uff0e\uff15', 'ja')).toBe('12.50')
    expect(read('\u0661\u066c\u0662\u0663\u0664\u066b\u0665\u0660', 'ar')).toBe('1234.50')
    expect(read('1\u066c234', 'es')).toBe('1234.00')
    expect(read('1\u066b234', 'es')).toBe('too-many-decimals')
  })

  it('keeps only amounts that JavaScript numbers hold exactly', () => {
    expect(read('9999999999999.99')).toBe('9999999999999.99')
    expect(read('10000000000000.00')).toBe('too-large')
    expect(read('999999999999999', 'en', 'JPY')).toBe('999999999999999')
    expect(read('1000000000000000', 'en', 'JPY')).toBe('too-large')
  })
})

describe('interpreted', () => {
  it.each([
    ['1234', 'es', false],
    ['12,50', 'es', false],
    ['12.50', 'es', true],
    ['1.234', 'es', true],
    ['1 234', 'fr', true],
    ['12,50 €', 'es', false],
  ])('%s in %s: %s', (text, locale, expected) => {
    expect(isInterpreted(text, locale)).toBe(expected)
  })
})
