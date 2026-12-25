import { decimalsToWrite } from './plain-amount'

export interface AmountFormat {
  locale: string
  currency: string | undefined
  decimals: number
  decimalSeparator: string
  groupSeparator: string
  currencyMarks: readonly string[]
}

export interface CurrencySymbol {
  text: string
  position: 'before' | 'after'
}

const LANGUAGES_OF_USUAL_SYMBOLS = ['en', 'en-001']
const ENOUGH_TO_BE_GROUPED = 1_234_567.8
const BIDI_CONTROLS = /[\u200e\u200f\u061c\u202a-\u202e\u2066-\u2069]/g

export function createAmountFormat(locale: string, currency: string | undefined, decimals: number): AmountFormat {
  const parts = numberFormat(locale).formatToParts(ENOUGH_TO_BE_GROUPED)
  const separator = (type: 'decimal' | 'group') => parts.find((part) => part.type === type)?.value ?? ''
  return {
    locale,
    currency,
    decimals,
    decimalSeparator: separator('decimal'),
    groupSeparator: separator('group'),
    currencyMarks: currency ? marksOf(currency, locale) : [],
  }
}

export function formatAmount(amount: string, { locale, decimals }: AmountFormat): string {
  if (!amount) return ''
  return numberFormat(locale, fractionDigits(decimalsToWrite(amount, decimals))).format(exactly(amount))
}

export function formatWithCurrency(
  amount: string,
  { locale, currency, decimals }: AmountFormat,
  currencyDisplay: 'symbol' | 'name',
): string {
  const style = currency ? ({ style: 'currency', currency, currencyDisplay } as const) : {}
  return numberFormat(locale, { ...style, ...fractionDigits(decimalsToWrite(amount, decimals)) }).format(exactly(amount))
}

export function symbolOf(currency: string, locale: string): CurrencySymbol {
  const types = numberFormat(locale, { style: 'currency', currency })
    .formatToParts(1)
    .map((part) => part.type)
  return {
    text: symbolText(currency, locale, 'symbol'),
    position: types.indexOf('currency') < types.indexOf('integer') ? 'before' : 'after',
  }
}

export function currencyName(currency: string, locale: string): string {
  return new Intl.DisplayNames(locale, { type: 'currency' }).of(currency) ?? currency
}

export function withoutBidiControls(text: string): string {
  return text.replace(BIDI_CONTROLS, '')
}

function marksOf(currency: string, locale: string): string[] {
  const symbols = [locale, ...LANGUAGES_OF_USUAL_SYMBOLS].flatMap((language) => [
    symbolText(currency, language, 'symbol'),
    symbolText(currency, language, 'narrowSymbol'),
  ])
  return [...new Set([...symbols, currency])].sort((first, second) => second.length - first.length)
}

function symbolText(currency: string, locale: string, currencyDisplay: 'symbol' | 'narrowSymbol'): string {
  const parts = numberFormat(locale, { style: 'currency', currency, currencyDisplay }).formatToParts(1)
  return withoutBidiControls(parts.find((part) => part.type === 'currency')?.value ?? currency)
}

function numberFormat(locale: string, options: Intl.NumberFormatOptions = {}): Intl.NumberFormat {
  return new Intl.NumberFormat(locale, { numberingSystem: 'latn', ...options })
}

function exactly(amount: string): Intl.StringNumericLiteral {
  return amount as Intl.StringNumericLiteral
}

function fractionDigits(digits: number) {
  return { minimumFractionDigits: digits, maximumFractionDigits: digits }
}
