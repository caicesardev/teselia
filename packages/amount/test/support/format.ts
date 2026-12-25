import { type AmountFormat, createAmountFormat } from '../../src/core/amount-format'
import { decimalsOfCurrency } from '../../src/core/currency'

export function formatOf(locale: string, currency = 'EUR', decimals = decimalsOfCurrency(currency)): AmountFormat {
  return createAmountFormat(locale, currency, decimals)
}
