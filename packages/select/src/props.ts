export interface TesSelectProps {
  label?: string
  hint?: string
  autocomplete?: string
  required?: boolean
  readonly?: boolean
  textRequired?: string
  textUnknown?: string
  textResults?: string
  textResult?: string
  textNoResults?: string
}

export const TES_SELECT_DEFAULTS = {
  autocomplete: 'off',
  required: false,
  readonly: false,
  textRequired: 'Choose an option',
  textUnknown: 'Choose an option from the list',
  textResults: 'Options available: {count}',
  textResult: 'Option available: {option}',
  textNoResults: 'No options found',
}

export type ResolvedTesSelectProps = Readonly<TesSelectProps & typeof TES_SELECT_DEFAULTS>
