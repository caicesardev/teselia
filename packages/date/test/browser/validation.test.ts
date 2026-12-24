import { afterEach, describe, expect, it, vi } from 'vitest'
import { userEvent } from 'vitest/browser'
import {
  errorText,
  expectNoAxeViolations,
  fieldOf,
  fieldsOf,
  focusedField,
  markedFields,
  renderDate,
  renderInForm,
  textsOf,
  typeDate,
} from '../support/date'

const ALL = ['day', 'month', 'year']

afterEach(() => {
  document.body.innerHTML = ''
  vi.restoreAllMocks()
})

describe('messages', () => {
  it.each([
    ['a missing month and year', { day: '25' }, 'Enter the month and year', ['month', 'year']],
    ['an impossible month', { day: '25', month: '13', year: '1990' }, 'The month must be between 1 and 12', ['month']],
    ['a two-digit year', { day: '25', month: '12', year: '90' }, 'The year must have 4 digits', ['year']],
    ['an impossible day', { day: '31', month: '2', year: '2026' }, 'The day must be between 1 and 28', ['day']],
    ['a date before min', { day: '31', month: '12', year: '1899' }, 'The date must be 1 January 1900 or later', ALL],
    ['a date after max', { day: '1', month: '1', year: '2027' }, 'The date must be 31 December 2026 or earlier', ALL],
  ])('explains %s and marks only what fails, also when it is not required', async (_name, texts, message, marked) => {
    const { el, button } = await renderInForm('min="1900-01-01" max="2026-12-31"')

    await typeDate(el, texts)
    button.focus()

    await expect.poll(() => errorText(el)).toBe(message)
    expect(markedFields(el)).toEqual(marked)
    expect(el.validationMessage).toBe(message)
    expect(el.checkValidity()).toBe(false)
  })

  it('sets the validity flag of each case', async () => {
    const { el } = await renderInForm('required min="2000-01-01" max="2026-12-31"')
    expect(el.validity.valueMissing).toBe(true)

    await typeDate(el, { day: '1' })
    expect(el.validity.badInput).toBe(true)

    el.value = '1999-12-31'
    expect(el.validity.rangeUnderflow).toBe(true)
    el.value = '2027-01-01'
    expect(el.validity.rangeOverflow).toBe(true)
    el.value = '2026-12-31'
    expect(el.validity.valid).toBe(true)
  })

  it('writes names and dates in the page language, inside custom texts', async () => {
    const el = await renderDate(
      'lang="es" max="2026-12-31" text-missing="Escribe el {fields}" text-max="La fecha no puede pasar del {max}"',
    )

    await typeDate(el, { day: '25' })
    expect(el.validationMessage).toBe('Escribe el mes y año')

    el.value = '2027-01-01'
    expect(el.validationMessage).toBe('La fecha no puede pasar del 31 de diciembre de 2026')
  })

  it('lists the missing fields in their order on screen, with custom names', async () => {
    const el = await renderDate('lang="en-US" text-day="DD" text-month="MM"')

    await typeDate(el, { year: '1990' })

    expect(el.validationMessage).toBe('Enter the MM and DD')
  })

  it('ignores a limit that is not a real date, with a warning', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})

    const el = await renderDate('max="today" value="2999-01-01"')

    expect(el.checkValidity()).toBe(true)
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('`max` must be a real date'))
  })
})

describe('error timing', () => {
  it('waits until focus leaves the group', async () => {
    const { el, button } = await renderInForm()

    await typeDate(el, { day: '25' })
    await userEvent.tab()
    expect(focusedField(el)).toBe('month')
    expect(errorText(el)).toBe('')

    button.focus()
    await expect.poll(() => errorText(el)).toBe('Enter the month and year')
  })

  it('shows nothing when people go through without typing', async () => {
    const { el, button } = await renderInForm('required')

    fieldOf(el, 'day').focus()
    button.focus()
    await new Promise((resolve) => setTimeout(resolve, 50))

    expect(errorText(el)).toBe('')
    expect(markedFields(el)).toEqual([])
  })

  it('follows the corrections once shown, and links the error to the group', async () => {
    const { el, button } = await renderInForm('hint="As in your passport"')
    const group = el.shadowRoot?.querySelector('[role="group"]') as HTMLElement
    expect(group.getAttribute('aria-describedby')).toBe('hint')

    await typeDate(el, { day: '31', month: '2', year: '2026' })
    button.focus()
    await expect.poll(() => group.getAttribute('aria-describedby')).toBe('hint error')

    await typeDate(el, { day: '28' })
    await expect.poll(() => errorText(el)).toBe('')
    expect(group.getAttribute('aria-describedby')).toBe('hint')
  })
})

describe('focus on the failing field', () => {
  it('goes there when the form is submitted with the button', async () => {
    const { el, button, submissions } = await renderInForm()
    await typeDate(el, { day: '25', month: '12', year: '90' })

    await userEvent.click(button)

    expect(submissions).toEqual([])
    await expect.poll(() => focusedField(el)).toBe('year')
  })

  it('goes there when the form is submitted with Enter from another field', async () => {
    const { el, submissions } = await renderInForm()
    await typeDate(el, { month: '12', year: '1990' })

    await userEvent.keyboard('{Enter}')

    expect(submissions).toEqual([])
    await expect.poll(() => focusedField(el)).toBe('day')
  })

  it('goes there with reportValidity() and with focus()', async () => {
    const { el, button } = await renderInForm()
    await typeDate(el, { day: '25', month: '13', year: '1990' })
    button.focus()

    el.reportValidity()
    await expect.poll(() => focusedField(el)).toBe('month')

    button.focus()
    el.focus()
    expect(focusedField(el)).toBe('month')
  })

  it('does not steal focus from another control that fails first', async () => {
    const { el, form } = await renderInForm('required')
    const first = Object.assign(document.createElement('input'), { required: true })
    form.prepend(first)

    form.requestSubmit()

    expect(document.activeElement).toBe(first)
    await expect.poll(() => errorText(el)).toBe('Enter the date')
  })

  it('does not move while typing when the page only checks the validity', async () => {
    const { el, form } = await renderInForm()
    await typeDate(el, { year: '1990' })

    form.checkValidity()
    await new Promise((resolve) => setTimeout(resolve, 50))

    expect(focusedField(el)).toBe('year')
  })
})

describe('custom errors', () => {
  it('shows a server error at once on all the fields, until the next edit', async () => {
    const { el, submissions, button } = await renderInForm('value="1990-12-25"')

    el.setCustomValidity('This does not match our records')
    await expect.poll(() => errorText(el)).toBe('This does not match our records')
    expect(markedFields(el)).toEqual(ALL)
    expect(el.validity.customError).toBe(true)

    await typeDate(el, { day: '24' })
    await expect.poll(() => errorText(el)).toBe('')
    await userEvent.click(button)
    expect(submissions).toEqual(['1990-12-24'])
  })
})

describe('accessibility of errors', () => {
  it('has no axe violations, and does not rely on color alone', async () => {
    const { el, button } = await renderInForm('hint="As in your passport"')
    await typeDate(el, { day: '25', month: '13', year: '1990' })
    button.focus()
    await expect.poll(() => markedFields(el)).toEqual(['month'])

    expect(getComputedStyle(fieldOf(el, 'month')).boxShadow).not.toBe('none')
    expect(getComputedStyle(fieldOf(el, 'day')).boxShadow).toBe('none')
    await expectNoAxeViolations(el)
  })

  it('exposes required on every field', async () => {
    const el = await renderDate('required')

    expect(fieldsOf(el).every((field) => field.required)).toBe(true)
    expect(textsOf(el)).toEqual(['', '', ''])
  })
})
