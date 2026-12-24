import { type CalendarDate, compareDates, daysInMonth, isMonth, isYear } from './calendar-date'
import type { FieldName } from './date-fields'
import { type DateTexts, isEmpty } from './date-texts'

export type DateValidityFlag = 'customError' | 'valueMissing' | 'badInput' | 'rangeUnderflow' | 'rangeOverflow'

export type DateProblemKind =
  | 'custom'
  | 'required'
  | 'missing'
  | 'month-range'
  | 'year-digits'
  | 'day-range'
  | 'before-min'
  | 'after-max'

export interface DateProblem {
  kind: DateProblemKind
  flag: DateValidityFlag
  fields: readonly FieldName[]
  lastDay?: number
}

export interface DateValidityInput {
  texts: DateTexts
  required: boolean
  min: CalendarDate | null
  max: CalendarDate | null
  hasCustomError: boolean
}

const ALL_FIELDS: readonly FieldName[] = ['day', 'month', 'year']

export function findProblem({ texts, required, min, max, hasCustomError }: DateValidityInput): DateProblem | null {
  if (hasCustomError) return { kind: 'custom', flag: 'customError', fields: ALL_FIELDS }
  if (isEmpty(texts)) return required ? { kind: 'required', flag: 'valueMissing', fields: ALL_FIELDS } : null

  const missing = ALL_FIELDS.filter((field) => texts[field] === '')
  if (missing.length > 0) return { kind: 'missing', flag: 'badInput', fields: missing }

  const date = { year: Number(texts.year), month: Number(texts.month), day: Number(texts.day) }
  if (!isMonth(date.month)) return { kind: 'month-range', flag: 'badInput', fields: ['month'] }
  if (!isYear(date.year)) return { kind: 'year-digits', flag: 'badInput', fields: ['year'] }

  const lastDay = daysInMonth(date.month, date.year)
  if (date.day < 1 || date.day > lastDay) return { kind: 'day-range', flag: 'badInput', fields: ['day'], lastDay }

  if (min && compareDates(date, min) < 0) return { kind: 'before-min', flag: 'rangeUnderflow', fields: ALL_FIELDS }
  if (max && compareDates(date, max) > 0) return { kind: 'after-max', flag: 'rangeOverflow', fields: ALL_FIELDS }
  return null
}
