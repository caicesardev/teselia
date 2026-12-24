import { afterEach, describe, expect, it, vi } from 'vitest'
import { userEvent } from 'vitest/browser'
import type { TesDateElement } from '../../src/index'
import { expectNoAxeViolations, fieldsOf, renderDate } from '../support/date'

const originalLanguage = document.documentElement.lang

const order = (el: TesDateElement) => fieldsOf(el).map((field) => field.id)
const labels = (el: TesDateElement) => fieldsOf(el).map((field) => field.labels?.[0]?.textContent)

afterEach(() => {
  document.body.innerHTML = ''
  document.documentElement.lang = originalLanguage
  vi.restoreAllMocks()
})

describe('<tes-date> order and names', () => {
  it.each([
    ['es', ['day', 'month', 'year'], ['Día', 'Mes', 'Año']],
    ['en', ['month', 'day', 'year'], ['Month', 'Day', 'Year']],
    ['en-GB', ['day', 'month', 'year'], ['Day', 'Month', 'Year']],
    ['ja', ['year', 'month', 'day'], ['年', '月', '日']],
    ['ar', ['day', 'month', 'year'], ['يوم', 'الشهر', 'السنة']],
    ['fa-IR', ['year', 'month', 'day'], ['سال', 'ماه', 'روز']],
    ['th-TH', ['day', 'month', 'year'], ['วัน', 'เดือน', 'ปี']],
  ])('follows the language %s', async (lang, expectedOrder, expectedLabels) => {
    const el = await renderDate(`lang="${lang}"`)

    expect(order(el)).toEqual(expectedOrder)
    expect(labels(el)).toEqual(expectedLabels)
  })

  it('shows the fields in the order of the DOM', async () => {
    const el = await renderDate('lang="ja"')
    const positions = fieldsOf(el).map((field) => field.getBoundingClientRect().left)

    expect(positions).toEqual([...positions].sort((a, b) => a - b))
  })

  it('follows changes of the page language and keeps what was typed in each field', async () => {
    document.documentElement.lang = 'es'
    const el = await renderDate()
    await userEvent.type(fieldsOf(el)[0] as HTMLInputElement, '25')

    document.documentElement.lang = 'ja'

    await expect.poll(() => order(el)).toEqual(['year', 'month', 'day'])
    expect(fieldsOf(el).map((field) => field.value)).toEqual(['', '', '25'])
  })

  it('follows changes of the language of an element that contains it', async () => {
    const el = await renderDate('')
    const container = el.parentElement as HTMLElement

    container.lang = 'es'
    await expect.poll(() => labels(el)).toEqual(['Día', 'Mes', 'Año'])

    container.lang = 'en-US'
    await expect.poll(() => labels(el)).toEqual(['Month', 'Day', 'Year'])
  })

  it('lets order, text-day, text-month and text-year override the language', async () => {
    const el = await renderDate('lang="en" order="dmy" text-day="DD" text-month="MM" text-year="YYYY"')

    expect(order(el)).toEqual(['day', 'month', 'year'])
    expect(labels(el)).toEqual(['DD', 'MM', 'YYYY'])
  })

  it('warns about an unknown order and uses the one of the language', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})

    const el = await renderDate('lang="es" order="ydm"')

    expect(order(el)).toEqual(['day', 'month', 'year'])
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('`order` must be'))
  })

  it('has no axe violations in a right-to-left language', async () => {
    await expectNoAxeViolations(await renderDate('lang="ar" dir="rtl"'))
  })
})
