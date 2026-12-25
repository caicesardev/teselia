import { type ComputedRef, computed, watchEffect } from 'vue'
import { createAmountFormat, currencyName, symbolOf } from '../core/amount-format'
import { decimalsOfCurrency, parseCurrency, parseDecimals } from '../core/currency'
import type { TesAmountState } from '../element'
import type { ResolvedTesAmountProps } from '../props'

export function useCurrency(props: ResolvedTesAmountProps, state: TesAmountState, locale: ComputedRef<string>) {
  const currency = computed(() => parseCurrency(props.currency))
  const ownDecimals = computed(() => parseDecimals(props.decimals))
  const decimals = computed(() => ownDecimals.value ?? decimalsOfCurrency(currency.value))

  const symbol = computed(() => (currency.value ? symbolOf(currency.value, locale.value) : undefined))
  const name = computed(
    () => props.textCurrency ?? (currency.value ? currencyName(currency.value, locale.value) : ''),
  )

  if (import.meta.env.DEV) {
    watchEffect(() => {
      if (!currency.value) console.warn('[tes-amount] `currency` must be an ISO 4217 code, such as "EUR".')
      if (props.decimals !== undefined && ownDecimals.value === undefined) {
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
