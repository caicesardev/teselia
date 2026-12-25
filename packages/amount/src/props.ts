export interface TesAmountProps {
  label?: string
  currency?: string
  hint?: string
  min?: string
  max?: string
  decimals?: number
  autocomplete?: 'transaction-amount' | 'off'
  required?: boolean
  readonly?: boolean
  textCurrency?: string
  textRequired?: string
  textNegative?: string
  textAmbiguous?: string
  textDecimals?: string
  textNoDecimals?: string
  textUnreadable?: string
  textMin?: string
  textMax?: string
}

export const TES_AMOUNT_DEFAULTS = {
  required: false,
  readonly: false,
  textRequired: 'Enter the amount',
  textNegative: 'The amount cannot be negative',
  textAmbiguous: 'Enter the amount without thousands separators',
  textDecimals: 'Use up to {decimals} decimals',
  textNoDecimals: 'Enter the amount without decimals',
  textUnreadable: 'Enter an amount, such as {example}',
  textMin: 'The amount must be {min} or more',
  textMax: 'The amount must be {max} or less',
}

export type ResolvedTesAmountProps = Readonly<TesAmountProps & typeof TES_AMOUNT_DEFAULTS>
