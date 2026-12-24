import { describe, expect, it } from 'vitest'
import {
  type FieldName,
  fieldsInLocaleOrder,
  fieldsInOrder,
  isFieldOrder,
  localizedFieldName,
} from '../../src/core/date-fields'

const FIELDS: FieldName[] = ['day', 'month', 'year']

describe('fieldsInLocaleOrder', () => {
  it.each([
    ['es', ['day', 'month', 'year']],
    ['en', ['month', 'day', 'year']],
    ['en-GB', ['day', 'month', 'year']],
    ['ja', ['year', 'month', 'day']],
    ['sv', ['year', 'month', 'day']],
    ['ar', ['day', 'month', 'year']],
    ['fa-IR', ['year', 'month', 'day']],
    ['th-TH', ['day', 'month', 'year']],
  ])('%s', (locale, fields) => {
    expect(fieldsInLocaleOrder(locale)).toEqual(fields)
  })

  it('finds the year where the calendar of the locale writes it with an era', () => {
    expect(fieldsInLocaleOrder('ja-JP-u-ca-japanese')).toEqual(['year', 'month', 'day'])
    expect(fieldsInLocaleOrder('zh-u-ca-chinese')).toEqual(['year', 'month', 'day'])
  })
})

describe('fieldsInOrder and isFieldOrder', () => {
  it('knows the three orders', () => {
    expect(fieldsInOrder('dmy')).toEqual(['day', 'month', 'year'])
    expect(fieldsInOrder('mdy')).toEqual(['month', 'day', 'year'])
    expect(fieldsInOrder('ymd')).toEqual(['year', 'month', 'day'])
  })

  it('rejects anything else', () => {
    expect(['dmy', 'mdy', 'ymd'].every(isFieldOrder)).toBe(true)
    expect(['DMY', 'ydm', '', 'toString', undefined, null].some(isFieldOrder)).toBe(false)
  })
})

describe('localizedFieldName', () => {
  it.each([
    ['es', ['Día', 'Mes', 'Año']],
    ['en', ['Day', 'Month', 'Year']],
    ['de', ['Tag', 'Monat', 'Jahr']],
    ['ja', ['日', '月', '年']],
    ['tr', ['Gün', 'Ay', 'Yıl']],
  ])('%s', (locale, names) => {
    expect(FIELDS.map((field) => localizedFieldName(field, locale))).toEqual(names)
  })

  it('leaves Georgian names as they are, because their capitals are not used in sentences', () => {
    const plainNames = new Intl.DisplayNames('ka', { type: 'dateTimeField' })

    expect(localizedFieldName('day', 'ka')).toBe(plainNames.of('day'))
  })
})
