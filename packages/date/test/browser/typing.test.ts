import { afterEach, describe, expect, it } from 'vitest'
import { userEvent } from 'vitest/browser'
import { announcement, fieldOf, focusedField, pasteText, renderDate, renderInForm, textsOf, typeDate } from '../support/date'

function compose(input: HTMLInputElement, text: string): void {
  input.dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true, composed: true }))
  input.value = text
  input.dispatchEvent(new InputEvent('input', { bubbles: true, composed: true, inputType: 'insertCompositionText', data: text, isComposing: true }))
  input.dispatchEvent(new CompositionEvent('compositionend', { bubbles: true, composed: true, data: text }))
}

afterEach(() => {
  document.body.innerHTML = ''
})

describe('typing', () => {
  it('accepts only digits, up to the length of each field', async () => {
    const el = await renderDate()

    await typeDate(el, { day: '2a57', month: '123', year: '19901' })

    expect(textsOf(el)).toEqual(['25', '12', '1990'])
  })

  it('never rewrites what was typed: 7 stays 7', async () => {
    const el = await renderDate()

    await typeDate(el, { day: '7', month: '3', year: '1990' })
    await userEvent.tab()

    expect(textsOf(el)).toEqual(['7', '3', '1990'])
    expect(el.value).toBe('1990-03-07')
  })

  it('keeps the caret in place when a letter is typed in the middle', async () => {
    const el = await renderDate('value="1990-12-25"')
    const year = fieldOf(el, 'year')
    year.focus()
    year.setSelectionRange(2, 2)

    await userEvent.keyboard('x')

    expect(year.value).toBe('1990')
    expect(year.selectionStart).toBe(2)
  })

  it('normalizes full-width digits when an input method finishes, not before', async () => {
    const el = await renderDate()

    compose(fieldOf(el, 'year'), '１９９０')

    expect(fieldOf(el, 'year').value).toBe('1990')
  })

  it('announces a rejected letter once typing pauses, and forgets it with the next digit', async () => {
    const el = await renderDate()
    fieldOf(el, 'day').focus()

    await userEvent.keyboard('x')
    expect(announcement(el)).toBe('')
    await expect.poll(() => announcement(el)).toBe('Only digits are allowed')

    await userEvent.keyboard('2')
    await expect.poll(() => announcement(el)).toBe('')
  })

  it('does not announce a date separator, which people type out of habit', async () => {
    const el = await renderDate()
    fieldOf(el, 'day').focus()

    await userEvent.keyboard('25/')
    await new Promise((resolve) => setTimeout(resolve, 700))

    expect(fieldOf(el, 'day').value).toBe('25')
    expect(announcement(el)).toBe('')
  })
})

describe('focus', () => {
  it('stays in the field when it is complete, and when it is emptied', async () => {
    const el = await renderDate('lang="en-GB"')
    fieldOf(el, 'day').focus()
    await userEvent.keyboard('25')
    expect(focusedField(el)).toBe('day')

    await userEvent.tab()
    expect(focusedField(el)).toBe('month')
    await userEvent.keyboard('1{Backspace}{Backspace}')

    expect(focusedField(el)).toBe('month')
  })

  it('does not change the numbers with the arrow keys', async () => {
    const el = await renderDate('value="1990-12-25"')
    fieldOf(el, 'day').focus()

    await userEvent.keyboard('{ArrowUp}{ArrowDown}{ArrowDown}')

    expect(el.value).toBe('1990-12-25')
  })
})

describe('pasting', () => {
  it.each(['day', 'month', 'year'] as const)('fills the three fields from the %s field, without moving focus', async (name) => {
    const el = await renderDate('lang="en-GB"')
    fieldOf(el, name).focus()

    const handled = pasteText(fieldOf(el, name), '25/12/1990')

    expect(handled).toBe(true)
    expect(el.value).toBe('1990-12-25')
    await expect.poll(() => textsOf(el)).toEqual(['25', '12', '1990'])
    expect(focusedField(el)).toBe(name)
  })

  it('follows the order of the fields', async () => {
    const british = await renderDate('lang="en-GB"')
    const american = await renderDate('lang="en-US"')

    pasteText(fieldOf(british, 'day'), '05/03/1990')
    pasteText(fieldOf(american, 'month'), '05/03/1990')

    expect(british.value).toBe('1990-03-05')
    expect(american.value).toBe('1990-05-03')
  })

  it('announces the date it filled in, in the page language', async () => {
    const el = await renderDate('lang="es"')

    pasteText(fieldOf(el, 'day'), '1990-12-25')

    await expect.poll(() => announcement(el)).toBe('25 de diciembre de 1990')
  })

  it('leaves anything else to the browser', async () => {
    const el = await renderDate()

    expect(pasteText(fieldOf(el, 'day'), '25')).toBe(false)
    expect(el.value).toBe('')
  })

  it('does nothing when it is readonly', async () => {
    const el = await renderDate('readonly value="1990-12-25"')

    pasteText(fieldOf(el, 'day'), '2000-01-01')

    expect(el.value).toBe('1990-12-25')
  })

  it('works with the real clipboard', async () => {
    const { el } = await renderInForm()
    const source = Object.assign(document.createElement('input'), { value: '1990-12-25' })
    document.body.append(source)
    source.select()
    await userEvent.copy()

    fieldOf(el, 'month').focus()
    await userEvent.paste()

    expect(el.value).toBe('1990-12-25')
  })
})
