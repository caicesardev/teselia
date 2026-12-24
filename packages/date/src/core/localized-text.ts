import type { CalendarDate } from './calendar-date'

export function formatLongDate({ year, month, day }: CalendarDate, locale: string): string {
  return new Intl.DateTimeFormat(locale, { calendar: 'gregory', dateStyle: 'long', timeZone: 'UTC' }).format(
    Date.UTC(year, month - 1, day),
  )
}
