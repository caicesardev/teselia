export interface CalendarDate {
  year: number
  month: number
  day: number
}

export const MIN_YEAR = 1000
export const MAX_YEAR = 9999

const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/
const LONGEST_MONTH = 31
const DAYS_PER_MONTH = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]

export function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0
}

export function isMonth(month: number): boolean {
  return Number.isInteger(month) && month >= 1 && month <= 12
}

export function isYear(year: number): boolean {
  return Number.isInteger(year) && year >= MIN_YEAR && year <= MAX_YEAR
}

export function daysInMonth(month: number, year: number): number {
  if (month === 2 && isLeapYear(year)) return 29
  return DAYS_PER_MONTH[month - 1] ?? LONGEST_MONTH
}

export function isRealDate({ year, month, day }: CalendarDate): boolean {
  return isYear(year) && isMonth(month) && Number.isInteger(day) && day >= 1 && day <= daysInMonth(month, year)
}

export function parseIsoDate(text: string | null | undefined): CalendarDate | null {
  const match = ISO_DATE.exec(text?.trim() ?? '')
  if (!match) return null
  const date = { year: Number(match[1]), month: Number(match[2]), day: Number(match[3]) }
  return isRealDate(date) ? date : null
}

export function formatIsoDate({ year, month, day }: CalendarDate): string {
  return [String(year), String(month).padStart(2, '0'), String(day).padStart(2, '0')].join('-')
}

export function compareDates(first: CalendarDate, second: CalendarDate): number {
  return first.year - second.year || first.month - second.month || first.day - second.day
}
