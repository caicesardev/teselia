import { toAsciiDigits } from '@teselia/shared'
import { type CalendarDate, formatIsoDate, isRealDate, parseIsoDate } from './calendar-date'
import type { FieldName } from './date-fields'

export type DateTexts = Readonly<Record<FieldName, string>>

export interface NormalizedDigits {
  digits: string
  rejectedCharacters: boolean
}

export const EMPTY_TEXTS: DateTexts = { day: '', month: '', year: '' }

const MAX_DIGITS = { day: 2, month: 2, year: 4 } satisfies Record<FieldName, number>
const NOT_A_DIGIT = /[^0-9]/g
const NEITHER_DIGIT_NOR_SEPARATOR = /[^0-9\s./-]/

export function normalizeDigits(raw: string, field: FieldName): NormalizedDigits {
  const text = toAsciiDigits(raw.normalize('NFKC'))
  return {
    digits: text.replace(NOT_A_DIGIT, '').slice(0, MAX_DIGITS[field]),
    rejectedCharacters: NEITHER_DIGIT_NOR_SEPARATOR.test(text),
  }
}

export function isEmpty(texts: DateTexts): boolean {
  return texts.day === '' && texts.month === '' && texts.year === ''
}

export function areSameTexts(first: DateTexts, second: DateTexts): boolean {
  return first.day === second.day && first.month === second.month && first.year === second.year
}

export function dateOfTexts(texts: DateTexts): CalendarDate | null {
  const date = { year: Number(texts.year), month: Number(texts.month), day: Number(texts.day) }
  return isRealDate(date) ? date : null
}

export function isoValueOfTexts(texts: DateTexts): string {
  const date = dateOfTexts(texts)
  return date ? formatIsoDate(date) : ''
}

export function textsOfIsoValue(value: string | null | undefined): DateTexts {
  const date = parseIsoDate(value)
  return date ? textsOfDate(date) : EMPTY_TEXTS
}

export function textsOfDate({ year, month, day }: CalendarDate): DateTexts {
  return { day: String(day).padStart(2, '0'), month: String(month).padStart(2, '0'), year: String(year) }
}

export function serializeTexts({ year, month, day }: DateTexts): string {
  return [year, month, day].join('-')
}

export function restoreTexts(saved: string): DateTexts {
  const [year = '', month = '', day = ''] = saved.split('-')
  return {
    day: normalizeDigits(day, 'day').digits,
    month: normalizeDigits(month, 'month').digits,
    year: normalizeDigits(year, 'year').digits,
  }
}
