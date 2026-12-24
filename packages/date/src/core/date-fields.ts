export type FieldName = 'day' | 'month' | 'year'
export type FieldOrder = 'dmy' | 'mdy' | 'ymd'

const FIELDS_BY_ORDER = {
  dmy: ['day', 'month', 'year'],
  mdy: ['month', 'day', 'year'],
  ymd: ['year', 'month', 'day'],
} satisfies Record<FieldOrder, FieldName[]>

const ANY_DATE = new Date(2000, 0, 1)
const SCRIPT_WITHOUT_SENTENCE_CASE = /^\p{Script=Georgian}/u

export function isFieldOrder(value: unknown): value is FieldOrder {
  return typeof value === 'string' && Object.hasOwn(FIELDS_BY_ORDER, value)
}

export function fieldsInOrder(order: FieldOrder): readonly FieldName[] {
  return FIELDS_BY_ORDER[order]
}

export function fieldsInLocaleOrder(locale: string): readonly FieldName[] {
  return new Intl.DateTimeFormat(locale, {
    calendar: 'gregory',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  })
    .formatToParts(ANY_DATE)
    .map((part) => part.type)
    .filter(isFieldName)
}

export function fieldNameInSentence(field: FieldName, locale: string): string {
  return new Intl.DisplayNames(locale, { type: 'dateTimeField' }).of(field) ?? field
}

export function fieldNameAsLabel(field: FieldName, locale: string): string {
  const name = fieldNameInSentence(field, locale)
  return SCRIPT_WITHOUT_SENTENCE_CASE.test(name) ? name : capitalized(name, locale)
}

function capitalized(text: string, locale: string): string {
  const [first = '', ...rest] = text
  return first.toLocaleUpperCase(locale) + rest.join('')
}

function isFieldName(type: string): type is FieldName {
  return type === 'day' || type === 'month' || type === 'year'
}
