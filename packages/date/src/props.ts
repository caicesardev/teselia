import type { FieldOrder } from './core/date-fields'

export interface TesDateProps {
  label?: string
  hint?: string
  min?: string
  max?: string
  order?: FieldOrder
  autocomplete?: 'bday' | 'off'
  required?: boolean
  readonly?: boolean
  textDay?: string
  textMonth?: string
  textYear?: string
  textInvalidCharacter?: string
  textRequired?: string
  textMissing?: string
  textMonthRange?: string
  textYearDigits?: string
  textDayRange?: string
  textMin?: string
  textMax?: string
}

export const TES_DATE_DEFAULTS = {
  required: false,
  readonly: false,
  textInvalidCharacter: 'Only digits are allowed',
  textRequired: 'Enter the date',
  textMissing: 'Enter the {fields}',
  textMonthRange: 'The month must be between 1 and 12',
  textYearDigits: 'The year must have 4 digits',
  textDayRange: 'The day must be between 1 and {max}',
  textMin: 'The date must be {min} or later',
  textMax: 'The date must be {max} or earlier',
}

export type ResolvedTesDateProps = Readonly<TesDateProps & typeof TES_DATE_DEFAULTS>
