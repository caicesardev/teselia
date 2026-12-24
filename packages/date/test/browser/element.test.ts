import { afterEach, describe, expect, it } from 'vitest'
import { page } from 'vitest/browser'
import { TesDateElement, define } from '../../src/index'
import { expectNoAxeViolations, fieldsOf, renderDate } from '../support/date'

const attributeOfFields = (el: TesDateElement, name: string) => fieldsOf(el).map((field) => field.getAttribute(name))

afterEach(() => {
  document.body.innerHTML = ''
})

describe('<tes-date> registration', () => {
  it('auto-registers as a form-associated custom element', () => {
    expect(customElements.get('tes-date')).toBe(TesDateElement)
    expect(TesDateElement.formAssociated).toBe(true)
  })

  it('can be registered under a custom tag name too', () => {
    define('my-date')

    expect(customElements.get('my-date')?.prototype).toBeInstanceOf(TesDateElement)
  })

  it('knows its form', async () => {
    const el = await renderDate('name="birth"', 'form')

    expect(el.form).toBe(el.closest('form'))
    expect(el.name).toBe('birth')
  })
})

describe('<tes-date> accessibility', () => {
  it('exposes a group named by the label, with three named text fields', async () => {
    await renderDate()
    const group = page.getByRole('group', { name: 'Date of birth' })

    await expect.element(group).toBeVisible()
    for (const name of ['Day', 'Month', 'Year']) {
      await expect.element(group.getByRole('textbox', { name })).toBeVisible()
    }
  })

  it('focuses the first field from focus()', async () => {
    const el = await renderDate()

    el.focus()

    expect(el.shadowRoot?.activeElement).toBe(fieldsOf(el)[0])
  })

  it('has no axe violations', async () => {
    await expectNoAxeViolations(await renderDate())
  })
})

describe('<tes-date> autofill', () => {
  it('asks for the parts of a birthday only when told that it is one', async () => {
    const birthday = await renderDate('order="dmy" autocomplete="bday"')
    const otherDate = await renderDate()

    expect(attributeOfFields(birthday, 'autocomplete')).toEqual(['bday-day', 'bday-month', 'bday-year'])
    expect(attributeOfFields(otherDate, 'autocomplete')).toEqual(['off', 'off', 'off'])
  })

  it('names the parts of a birthday, so browsers suggest what was typed in other forms', async () => {
    const birthday = await renderDate('order="dmy" autocomplete="bday" name="birth"', 'form')

    expect(attributeOfFields(birthday, 'name')).toEqual(['bday-day', 'bday-month', 'bday-year'])
    expect([...new FormData(birthday.form as HTMLFormElement).keys()]).not.toContain('bday-day')
  })
})
