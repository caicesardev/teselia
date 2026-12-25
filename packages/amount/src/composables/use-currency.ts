import { type ComputedRef, computed, watchEffect } from 'vue'
import { createAmountFormat, currencyName, symbolOf } from '../core/amount-format'
import { decimalsOfCurrency, isDecimalCount, parseCurrency } from '../core/currency'
import type { TesAmountState } from '../element'
import type { ResolvedTesAmountProps } from '../props'

export function useCurrency(props: ResolvedTesAmountProps, state: TesAmountState, locale: ComputedRef<string>) {
  const currency = computed(() => parseCurrency(props.currency))
  const decimals = computed(() =>
    isDecimalCount(props.decimals) ? props.decimals : decimalsOfCurrency(currency.value),
  )

  const symbol = computed(() => (currency.value ? symbolOf(currency.value, locale.value) : undefined))
  const name = computed(
    () => props.textCurrency ?? (currency.value ? currencyName(currency.value, locale.value) : ''),
  )

  if (import.meta.env.DEV) {
    watchEffect(() => {
      if (!currency.value) console.warn('[tes-amount] `currency` must be an ISO 4217 code, such as "EUR".')
      if (props.decimals !== undefined && !isDecimalCount(props.decimals)) {
        console.warn('[tes-amount] `decimals` must be a whole number from 0 to 4. Using the decimals of the currency.')
      }
    })
  }

  watchEffect(
    () => {
      state.format = createAmountFormat(locale.value, currency.value, decimals.value)
    },
    { flush: 'sync' },
  )

  return { symbol, currencyName: name }
}
