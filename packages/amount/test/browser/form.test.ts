import { afterEach, describe, expect, it, vi } from 'vitest'
import { userEvent } from 'vitest/browser'
import type { TesAmountElement } from '../../src/index'
import {
  errorText,
  expectNoAxeViolations,
  inputOf,
  renderAmount,
  renderInForm,
  typeAmount,
  typeAndLeave,
} from '../support/amount'

function recordEvents(el: TesAmountElement): string[] {
  const events: string[] = []
  for (const name of ['input', 'change']) {
    el.addEventListener(name, (event) => events.push(`${name} ${(event as CustomEvent).detail.value}`))
  }
  return events
}

afterEach(() => {
  document.body.innerHTML = ''
  vi.restoreAllMocks()
})

describe('value', () => {
  it('starts from the attribute, always with the decimals of the currency', async () => {
    const { el, form } = await renderInForm('lang="es" value="1234.5"')

    expect(el.value).toBe('1234.50')
    expect(inputOf(el).value).toBe('1234,50')
    expect(new FormData(form).get('rent')).toBe('1234.50')
  })

  it('accepts a number from code', async () => {
    const el = await renderAmount()

    el.value = 12.5 as unknown as string

    expect(el.value).toBe('12.50')
  })

  it('is empty, with a warning, for anything that is not a plain amount', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const el = await renderAmount('value="12"')

    el.value = '1.234,50'

    expect(el.value).toBe('')
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('1.234,50'))
  })

  it('keeps an amount with too many decimals visible, as an error', async () => {
    const el = await renderAmount('lang="en" value="12.345"')

    expect(inputOf(el).value).toBe('12.345')
    expect(el.value).toBe('')
    expect(el.validity.badInput).toBe(true)
  })

  it('is written again when the language changes, never read again', async () => {
    const el = await renderAmount('lang="es" value="1234567.5"')

    el.lang = 'en'
    await expect.poll(() => inputOf(el).value).toBe('1,234,567.50')
    expect(el.value).toBe('1234567.50')
  })

  it('takes the decimals of the new currency when it changes', async () => {
    const el = await renderAmount('lang="en" value="1234"')

    el.setAttribute('currency', 'KWD')
    await expect.poll(() => inputOf(el).value).toBe('1,234.000')
    expect(el.value).toBe('1234.000')

    el.setAttribute('currency', 'JPY')
    await expect.poll(() => inputOf(el).value).toBe('1,234')
    expect(el.value).toBe('1234')
  })

  it('does not round an amount that does not fit in the new currency', async () => {
    const el = await renderAmount('lang="en" value="12.50"')

    el.setAttribute('currency', 'JPY')

    await expect.poll(() => el.validationMessage).toBe('Enter the amount without decimals')
    expect(inputOf(el).value).toBe('12.50')
    expect(el.value).toBe('')
  })

  it('can have fewer decimals than the currency', async () => {
    const el = await renderAmount('lang="en" decimals="0" value="1234"')

    expect(el.value).toBe('1234')
    expect(inputOf(el).value).toBe('1,234')
  })

  it('accepts the decimals as a text, like Vue templates give them', async () => {
    const el = await renderAmount('lang="en"')
    Object.assign(el, { decimals: '0' })
    await typeAndLeave(el, '12.50')

    await expect.poll(() => el.validationMessage).toBe('Enter the amount without decimals')
  })

  it('is restored by the browser, readable or not', async () => {
    const el = await renderAmount('lang="es"')

    el.formStateRestoreCallback('typed:1,234', 'restore')
    await expect.poll(() => inputOf(el).value).toBe('1,234')

    el.formStateRestoreCallback('amount:12.50', 'restore')
    await expect.poll(() => inputOf(el).value).toBe('12,50')

    el.formStateRestoreCallback('something else', 'restore')
    await expect.poll(() => inputOf(el).value).toBe('')
  })
})

describe('messages', () => {
  it.each([
    ['a negative amount', '-50', 'The amount cannot be negative'],
    ['too many decimals', '12.345', 'Use up to 2 decimals'],
    ['anything else', 'abc', 'Enter an amount, such as 1,234.50'],
    ['an amount below min', '9.99', 'The amount must be €10.00 or more'],
    ['an amount above max', '2000.01', 'The amount must be €2,000.00 or less'],
  ])('explain %s on leaving, also when it is not required', async (_name, typed, message) => {
    const el = await renderAmount('lang="en" min="10" max="2000"')

    await typeAmount(el, typed)
    expect(errorText(el)).toBe('')
    inputOf(el).blur()

    await expect.poll(() => errorText(el)).toBe(message)
    expect(el.validationMessage).toBe(message)
    expect(inputOf(el).getAttribute('aria-invalid')).toBe('true')
    expect(inputOf(el).getAttribute('aria-describedby')).toBe('error')
    expect(el.checkValidity()).toBe(false)
  })

  it('ask for an ambiguous amount without separators', async () => {
    const el = await renderAmount('lang="fr"')

    await typeAndLeave(el, '1.234')

    await expect.poll(() => errorText(el)).toBe('Enter the amount without thousands separators')
  })

  it('give an example without decimals when there are none', async () => {
    const el = await renderAmount('lang="en" decimals="0"')

    await typeAmount(el, 'abc')

    expect(el.validationMessage).toBe('Enter an amount, such as 1,235')
  })

  it('give the largest amount that can be sent when there is no max', async () => {
    const el = await renderAmount('lang="en"')

    await typeAmount(el, '99999999999999')

    expect(el.validationMessage).toBe('The amount must be €9,999,999,999,999.99 or less')
    expect(el.validity.rangeOverflow).toBe(true)
  })

  it('use the custom texts, with amounts in the page language', async () => {
    const el = await renderAmount('lang="es" max="1500" value="2000" text-max="No puede pasar de {max}"')

    expect(el.validationMessage).toBe('No puede pasar de 1500,00\u00a0€')
  })

  it('go away as soon as the amount is right', async () => {
    const el = await renderAmount('lang="en"')
    await typeAndLeave(el, 'abc')
    await expect.poll(() => errorText(el)).not.toBe('')

    await typeAmount(el, '12')

    await expect.poll(() => errorText(el)).toBe('')
  })

  it('has no axe violations while an error is shown', async () => {
    const el = await renderAmount('lang="en" hint="Without bills"')
    await typeAndLeave(el, 'abc')
    await expect.poll(() => errorText(el)).not.toBe('')

    await expectNoAxeViolations(el)
  })
})

describe('validity', () => {
  it('sets the flag of each case', async () => {
    const el = await renderAmount('required min="1" max="10"')
    expect(el.validity.valueMissing).toBe(true)

    await typeAmount(el, 'abc')
    expect(el.validity.badInput).toBe(true)

    el.value = '0.99'
    expect(el.validity.rangeUnderflow).toBe(true)
    el.value = '10.01'
    expect(el.validity.rangeOverflow).toBe(true)
    for (const limit of ['1', '10']) {
      el.value = limit
      expect(el.validity.valid, limit).toBe(true)
    }
  })

  it('accepts zero', async () => {
    const el = await renderAmount('required value="0"')

    expect(el.validity.valid).toBe(true)
  })

  it('shows a custom error until the next edit', async () => {
    const el = await renderAmount('lang="en" value="12"')

    el.setCustomValidity('Too low for this month')
    await expect.poll(() => errorText(el)).toBe('Too low for this month')
    expect(el.validity.customError).toBe(true)

    await typeAmount(el, '15')
    await expect.poll(() => errorText(el)).toBe('')
  })

  it('stops the submission and focuses the field', async () => {
    const { el, button, submissions } = await renderInForm('required')

    await userEvent.click(button)

    await expect.poll(() => errorText(el)).toBe('Enter the amount')
    expect(el.shadowRoot?.activeElement).toBe(inputOf(el))
    expect(submissions).toEqual([])
  })

  it('ignores a limit that is not a plain amount, with a warning', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const el = await renderAmount('min="1,5" max="lots" value="1"')

    expect(el.validity.valid).toBe(true)
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('`min`'))
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('`max`'))
  })
})

describe('events', () => {
  it('fire input on every edit, and change once on leaving', async () => {
    const el = await renderAmount('lang="es"')
    const events = recordEvents(el)

    await typeAndLeave(el, '12')

    expect(events).toEqual(['input 1.00', 'input 12.00', 'change 12.00'])
  })

  it('fire no change for formatting, nor when the amount is the same', async () => {
    const el = await renderAmount('lang="es" value="1234"')
    const events = recordEvents(el)

    await typeAndLeave(el, '1234,00')

    expect(events.filter((event) => event.startsWith('change'))).toEqual([])
  })

  it('fire change when a text that cannot be read is left', async () => {
    const el = await renderAmount('lang="es"')
    const events = recordEvents(el)

    await typeAndLeave(el, 'a')

    expect(events).toEqual(['input ', 'change '])
  })

  it('do not fire when the value is set from code', async () => {
    const el = await renderAmount()
    const events = recordEvents(el)

    el.value = '12'
    await expect.poll(() => inputOf(el).value).not.toBe('')

    expect(events).toEqual([])
  })
})

describe('form', () => {
  it('submits with Enter, after a change event', async () => {
    const { el, submissions } = await renderInForm('lang="es"')
    const events = recordEvents(el)

    await typeAmount(el, '12.50')
    await userEvent.keyboard('{Enter}')

    expect(submissions).toEqual(['12.50'])
    expect(events.at(-1)).toBe('change 12.50')
  })

  it('goes back to the initial amount on reset', async () => {
    const { el, form } = await renderInForm('lang="en" value="12"')
    await typeAndLeave(el, 'abc')
    await expect.poll(() => errorText(el)).not.toBe('')

    form.reset()

    expect(el.value).toBe('12.00')
    await expect.poll(() => inputOf(el).value).toBe('12.00')
    expect(errorText(el)).toBe('')
  })

  it('is disabled with its fieldset, and not submitted', async () => {
    const { el, form } = await renderInForm('value="12"')
    const fieldset = document.createElement('fieldset')
    form.prepend(fieldset)
    fieldset.append(el)

    fieldset.disabled = true

    await expect.poll(() => inputOf(el).disabled).toBe(true)
    expect(new FormData(form).has('rent')).toBe(false)
  })

  it('is submitted but not editable when it is read-only', async () => {
    const { el, form } = await renderInForm('lang="en" value="12" readonly')

    await typeAmount(el, '5')

    expect(inputOf(el).readOnly).toBe(true)
    expect(new FormData(form).get('rent')).toBe('12.00')
  })
})
