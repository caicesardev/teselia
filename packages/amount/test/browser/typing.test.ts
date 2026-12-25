import { afterEach, describe, expect, it } from 'vitest'
import { userEvent } from 'vitest/browser'
import {
  announcement,
  errorText,
  inputOf,
  markedText,
  pasteAmount,
  placeCaret,
  renderAmount,
  typeAmount,
  typeAndLeave,
} from '../support/amount'

afterEach(() => {
  document.body.innerHTML = ''
})

describe('while typing', () => {
  it('neither changes nor filters what is typed', async () => {
    const el = await renderAmount('lang="es"')

    await typeAmount(el, '-1.234,5 abc')

    expect(inputOf(el).value).toBe('-1.234,5 abc')
    expect(el.value).toBe('')
  })

  it('keeps the value up to date', async () => {
    const el = await renderAmount('lang="es"')
    const values: string[] = []
    el.addEventListener('input', () => values.push(el.value))

    await typeAmount(el, '1.234')

    expect(values).toEqual(['1.00', '1.00', '1.20', '1.23', '1234.00'])
  })
})

describe('on leaving the field', () => {
  it.each([
    ['es', '12.50', '12,50'],
    ['es', '1234567.5', '1.234.567,50'],
    ['es', '1.234', '1234,00'],
    ['en', '1234,5', '1,234.50'],
    ['fr', '1234567,5', '1\u202f234\u202f567,50'],
    ['en', '€ 1234', '1,234.00'],
  ])('writes the amount like %s does: %s is %s', async (lang, typed, written) => {
    const el = await renderAmount(`lang="${lang}"`)

    await typeAndLeave(el, typed)

    await expect.poll(() => inputOf(el).value).toBe(written)
  })

  it('leaves a text that cannot be read as it is', async () => {
    const el = await renderAmount('lang="es"')

    await typeAndLeave(el, '1,234')

    await expect.poll(() => errorText(el)).not.toBe('')
    expect(inputOf(el).value).toBe('1,234')
  })

  it('empties a text of spaces', async () => {
    const el = await renderAmount()

    await typeAndLeave(el, '  ')

    await expect.poll(() => inputOf(el).value).toBe('')
  })
})

describe('editing a formatted amount', () => {
  it('keeps the separators until the first change', async () => {
    const el = await renderAmount('lang="es" value="1234567.5"')

    await userEvent.click(inputOf(el))

    expect(inputOf(el).value).toBe('1.234.567,50')
  })

  it.each([
    ['typing a digit', 5, '9', '12349|567,50', '12349567.50'],
    ['Backspace after a digit', 5, '{Backspace}', '123|567,50', '123567.50'],
    ['Backspace after a separator', 2, '{Backspace}', '|234567,50', '234567.50'],
    ['Delete before a separator', 1, '{Delete}', '1|34567,50', '134567.50'],
    ['Delete before a digit', 2, '{Delete}', '1|34567,50', '134567.50'],
  ])('drops them with the first one, caret in place: %s', async (_name, position, key, text, value) => {
    const el = await renderAmount('lang="es" value="1234567.5"')
    placeCaret(el, position)

    await userEvent.keyboard(key)

    expect(markedText(el)).toBe(text)
    expect(el.value).toBe(value)
  })

  it('never turns thousands into decimals when deleting from the end', async () => {
    const el = await renderAmount('lang="es" value="12345.5"')
    placeCaret(el, '12.345,50'.length)

    await userEvent.keyboard('{Backspace}{Backspace}{Backspace}{Backspace}')

    expect(markedText(el)).toBe('1234|')
    expect(el.value).toBe('1234.00')
  })

  it('goes on typing after the first edit', async () => {
    const el = await renderAmount('lang="es" value="1234567.5"')
    placeCaret(el, 5)

    await userEvent.keyboard('98')

    expect(markedText(el)).toBe('123498|567,50')
  })

  it('replaces the whole amount when it is selected', async () => {
    const el = await renderAmount('lang="es" value="12345.5"')

    await typeAmount(el, '1.5')

    expect(inputOf(el).value).toBe('1.5')
    expect(el.value).toBe('1.50')
  })
})

describe('pasting', () => {
  it('announces how a foreign amount was read, once', async () => {
    const el = await renderAmount('lang="en"')

    pasteAmount(el, '1.234,50')

    expect(el.value).toBe('1234.50')
    await expect.poll(() => announcement(el)).toBe('1,234.50 euros')
  })

  it('announces nothing for an unreadable text', async () => {
    const el = await renderAmount()

    pasteAmount(el, 'twelve')
    await new Promise((resolve) => setTimeout(resolve, 200))

    expect(announcement(el)).toBe('')
  })
})

describe('announcements on leaving', () => {
  it('say the amount when a separator was interpreted', async () => {
    const el = await renderAmount('lang="es"')

    await typeAndLeave(el, '1.234')

    await expect.poll(() => announcement(el)).toBe('1234,00 euros')
  })

  it('use the custom name of the currency', async () => {
    const el = await renderAmount('lang="es" text-currency="euros al mes"')

    await typeAndLeave(el, '12.50')

    await expect.poll(() => announcement(el)).toBe('12,50 euros al mes')
  })

  it('are not needed for a plain amount', async () => {
    const el = await renderAmount('lang="es"')

    await typeAndLeave(el, '1234,50')
    await new Promise((resolve) => setTimeout(resolve, 200))

    expect(announcement(el)).toBe('')
  })
})

describe('text composed with an input method', () => {
  it('is read when the composition ends', async () => {
    const el = await renderAmount('lang="ja"')
    const input = inputOf(el)
    input.focus()

    input.value = '\uff11\uff12'
    input.dispatchEvent(new InputEvent('input', { bubbles: true, composed: true, isComposing: true }))
    expect(el.value).toBe('')

    input.dispatchEvent(new CompositionEvent('compositionend', { bubbles: true, composed: true }))
    expect(el.value).toBe('12.00')
  })
})
