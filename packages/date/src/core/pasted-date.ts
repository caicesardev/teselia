import { toAsciiDigits } from '@teselia/shared'
import { type CalendarDate, isRealDate } from './calendar-date'
import type { FieldName } from './date-fields'

const INVISIBLE_FORMATTING = /\p{Cf}/gu
const YEAR_FIRST = /^(\d{4})[\s./\-年]+(\d{1,2})[\s./\-月]+(\d{1,2})[.日]?$/
const YEAR_LAST = /^(\d{1,2})[\s./-]+(\d{1,2})[\s./-]+(\d{4})\.?$/

export function parsePastedDate(text: string, order: readonly FieldName[]): CalendarDate | null {
  const clean = toAsciiDigits(text.normalize('NFKC')).replace(INVISIBLE_FORMATTING, '').trim()

  const [, ...yearFirst] = YEAR_FIRST.exec(clean)?.map(Number) ?? []
  if (yearFirst.length > 0) return dateFrom(yearFirst, ['year', 'month', 'day'])

  const [, ...yearLast] = YEAR_LAST.exec(clean)?.map(Number) ?? []
  if (yearLast.length > 0) return readYearLast(yearLast, order)

  return null
}

function readYearLast(numbers: number[], order: readonly FieldName[]): CalendarDate | null {
  const dayFirst = dateFrom(numbers, ['day', 'month', 'year'])
  const monthFirst = dateFrom(numbers, ['month', 'day', 'year'])
  if (dayFirst.day === dayFirst.month) return dayFirst

  const realDates = [dayFirst, monthFirst].filter(isRealDate)
  if (realDates.length === 1) return realDates[0] as CalendarDate
  if (order[0] === 'year') return null
  return order[0] === 'month' ? monthFirst : dayFirst
}

function dateFrom(numbers: number[], order: readonly FieldName[]): CalendarDate {
  const valueOf = (field: FieldName): number => numbers[order.indexOf(field)] ?? Number.NaN
  return { year: valueOf('year'), month: valueOf('month'), day: valueOf('day') }
}
