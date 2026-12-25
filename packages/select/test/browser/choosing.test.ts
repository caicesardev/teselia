import { afterEach, describe, expect, it } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import {
  announcement,
  errorText,
  highlightedOption,
  inputOf,
  isListOpen,
  leave,
  optionNamed,
  renderInForm,
  renderSelect,
  search,
  toggleOf,
  visibleOptions,
} from '../support/select'

afterEach(() => {
  document.body.innerHTML = ''
})

describe('opening the list', () => {
  it('opens with a click, highlighting the first option that can be chosen', async () => {
    const el = await renderSelect()
    await page.getByRole('combobox').click()

    await expect.poll(() => isListOpen(el)).toBe(true)
    expect(highlightedOption(el)).toBe('Åland Islands')
  })

  it('opens and closes with the arrow at the end, keeping the focus in the field', async () => {
    const el = await renderSelect('value="ES"')
    toggleOf(el).click()
    await expect.poll(() => isListOpen(el)).toBe(true)
    expect(el.shadowRoot?.activeElement).toBe(inputOf(el))
    expect(highlightedOption(el)).toBe('Spain')

    toggleOf(el).click()
    await expect.poll(() => isListOpen(el)).toBe(false)
    expect(el.value).toBe('ES')
  })

  it('does not open when it receives focus with the keyboard', async () => {
    const el = await renderSelect()
    await userEvent.tab()

    expect(el.shadowRoot?.activeElement).toBe(inputOf(el))
    expect(isListOpen(el)).toBe(false)
  })

  it('skips disabled options with the arrow keys', async () => {
    const el = await renderSelect('value="NL"')
    inputOf(el).focus()
    await userEvent.keyboard('{ArrowDown}{ArrowDown}')

    await expect.poll(() => highlightedOption(el)).toBe('North Korea')
  })

  it('stays closed when it is read-only or disabled', async () => {
    for (const attribute of ['readonly', 'disabled']) {
      const el = await renderSelect(`value="ES" ${attribute}`)
      inputOf(el).focus()
      await userEvent.keyboard('{ArrowDown}x')
      toggleOf(el).click()
      inputOf(el).click()

      expect(isListOpen(el), attribute).toBe(false)
      expect(inputOf(el).value, attribute).toBe('Spain')
    }
  })
})

describe('searching', () => {
  it('replaces the text of the current choice with the first key', async () => {
    const el = await renderSelect('value="ES"')
    await search(el, 'korea')

    expect(inputOf(el).value).toBe('korea')
    await expect.poll(() => visibleOptions(el)).toEqual(['North Korea', 'South Korea'])
  })

  it('does not change the value, nor highlight anything, while typing', async () => {
    const el = await renderSelect('value="ES"')
    await search(el, 'korea')

    expect(el.value).toBe('ES')
    expect(highlightedOption(el)).toBe('')
  })

  it('finds other names given in data-keywords', async () => {
    const el = await renderSelect()
    await search(el, 'holland')

    await expect.poll(() => visibleOptions(el)).toEqual(['Netherlands'])
  })

  it('says when there are no results', async () => {
    const el = await renderSelect()
    await search(el, 'zzz')

    await expect.poll(() => el.shadowRoot?.querySelector('.no-results')?.textContent).toBe('No options found')
    expect(inputOf(el).getAttribute('aria-expanded')).toBe('false')
  })
})

describe('announcements', () => {
  it.each([
    ['korea', 'Options available: 2'],
    ['finl', 'Option available: Finland'],
    ['zzz', 'No options found'],
    ['zeal', 'No options found'],
  ])('after searching %s say "%s"', async (text, message) => {
    const el = await renderSelect()
    await search(el, text)

    await expect.poll(() => announcement(el)).toBe(message)
  })

  it('use the texts of the page', async () => {
    const el = await renderSelect('text-result="Opción: {option}" text-results="Opciones: {count}"')
    await search(el, 'korea')
    await expect.poll(() => announcement(el)).toBe('Opciones: 2')

    await userEvent.keyboard(' s')
    await expect.poll(() => announcement(el)).toBe('Opción: South Korea')
  })

  it('stop when the person leaves', async () => {
    const el = await renderSelect()
    await search(el, 'korea')
    await leave(el)
    await new Promise((resolve) => setTimeout(resolve, 700))

    expect(announcement(el)).toBe('')
  })
})

describe('choosing', () => {
  it('chooses with a click', async () => {
    const el = await renderSelect()
    await page.getByRole('combobox').click()
    await page.getByRole('option', { name: 'Finland' }).click()

    expect(el.value).toBe('FI')
    expect(inputOf(el).value).toBe('Finland')
    expect(isListOpen(el)).toBe(false)
    expect(el.shadowRoot?.activeElement).toBe(inputOf(el))
  })

  it('ignores a click on a disabled option', async () => {
    const el = await renderSelect('value="ES"')
    inputOf(el).click()
    await expect.poll(() => isListOpen(el)).toBe(true)
    optionNamed(el, 'New Zealand').click()

    expect(el.value).toBe('ES')
    expect(isListOpen(el)).toBe(true)
  })

  it('chooses the highlighted option with Enter', async () => {
    const el = await renderSelect()
    await search(el, 'korea')
    await userEvent.keyboard('{ArrowDown}{ArrowDown}{Enter}')

    expect(el.value).toBe('KR')
  })

  it('chooses the only result with Enter, without highlighting it', async () => {
    const el = await renderSelect()
    await search(el, 'south k{Enter}')

    expect(el.value).toBe('KR')
    expect(isListOpen(el)).toBe(false)
  })

  it('chooses with Enter the option written in full, even when there are more results', async () => {
    const el = await renderSelect('', '<option>Nigeria</option><option>Niger</option>')
    await search(el, 'niger{Enter}')

    expect(el.value).toBe('Niger')
  })

  it('keeps searching when Enter does not say which option', async () => {
    const el = await renderSelect()
    await search(el, 'korea{Enter}')

    expect(el.value).toBe('')
    expect(isListOpen(el)).toBe(true)
    expect(inputOf(el).value).toBe('korea')
  })

  it('chooses with Tab only after moving with the arrows', async () => {
    const el = await renderSelect('value="ES"')
    inputOf(el).focus()
    await userEvent.keyboard('{ArrowDown}{ArrowUp}')
    await userEvent.tab()
    expect(el.value).toBe('KR')

    const untouched = await renderSelect()
    inputOf(untouched).focus()
    await userEvent.keyboard('{ArrowDown}')
    await expect.poll(() => highlightedOption(untouched)).toBe('Åland Islands')
    await userEvent.tab()
    expect(untouched.value).toBe('')
    await expect.poll(() => isListOpen(untouched)).toBe(false)
  })

  it('does not choose with Tab an option highlighted before typing again', async () => {
    const el = await renderSelect()
    await search(el, 'korea')
    await userEvent.keyboard('{ArrowDown}{ArrowDown}')
    await userEvent.keyboard('s')
    await userEvent.tab()

    expect(el.value).toBe('')
  })

  it('goes back to the previous choice with Escape', async () => {
    const el = await renderSelect('value="ES"')
    await search(el, 'fin{Escape}')

    expect(inputOf(el).value).toBe('Spain')
    expect(isListOpen(el)).toBe(false)
    await leave(el)
    expect(el.value).toBe('ES')
  })
})

describe('leaving the field', () => {
  it('chooses the option written in full', async () => {
    const el = await renderSelect()
    await search(el, 'aland islands')
    await leave(el)

    expect(el.value).toBe('AX')
    expect(inputOf(el).value).toBe('Åland Islands')
    expect(errorText(el)).toBe('')
  })

  it('removes the choice when the text was deleted', async () => {
    const el = await renderSelect('value="ES"')
    await search(el, '')
    await leave(el)

    expect(el.value).toBe('')
    expect(inputOf(el).value).toBe('')
    expect(errorText(el)).toBe('')
  })

  it('keeps any other text, with an error and no value', async () => {
    const el = await renderSelect('value="ES"')
    await search(el, 'fin')
    await leave(el)

    expect(inputOf(el).value).toBe('fin')
    expect(el.value).toBe('')
    expect(el.validity.badInput).toBe(true)
    await expect.poll(() => errorText(el)).toBe('Choose an option from the list')
    expect(inputOf(el).getAttribute('aria-invalid')).toBe('true')
  })

  it('lets the person fix the text that was kept', async () => {
    const el = await renderSelect()
    await search(el, 'finlan')
    await leave(el)
    inputOf(el).focus()
    await userEvent.keyboard('{End}d')
    expect(inputOf(el).value).toBe('finland')
    await leave(el)

    expect(el.value).toBe('FI')
    await expect.poll(() => errorText(el)).toBe('')
  })

  it('goes back to the kept text with Escape', async () => {
    const el = await renderSelect()
    await search(el, 'fin')
    await leave(el)
    await search(el, 'xyz{Escape}')

    expect(inputOf(el).value).toBe('fin')
    expect(el.validity.badInput).toBe(true)
    await new Promise((resolve) => setTimeout(resolve, 700))
    expect(announcement(el)).toBe('')
  })

  it('discards the kept text with Escape when the list is closed', async () => {
    const el = await renderSelect()
    await search(el, 'fin')
    await leave(el)
    inputOf(el).focus()
    await userEvent.keyboard('{Escape}')

    await expect.poll(() => inputOf(el).value).toBe('')
    expect(el.validity.valid).toBe(true)
    await expect.poll(() => errorText(el)).toBe('')
  })

  it('shows the results of the kept text when the list opens again', async () => {
    const el = await renderSelect()
    await search(el, 'fin')
    await leave(el)
    inputOf(el).click()

    await expect.poll(() => visibleOptions(el)).toEqual(['Finland'])
  })

  it('changes nothing when the list was only opened', async () => {
    const el = await renderSelect('value="ES"')
    await page.getByRole('combobox').click()
    await expect.poll(() => isListOpen(el)).toBe(true)
    await leave(el)

    expect(el.value).toBe('ES')
    expect(inputOf(el).value).toBe('Spain')
  })
})

describe('Enter and the form', () => {
  it('sends the form when the list is closed, and never while it is open', async () => {
    const { el, submissions } = await renderInForm()
    await search(el, 'korea{Enter}')
    await userEvent.keyboard(' south{Enter}')
    expect(submissions).toEqual([])

    await userEvent.keyboard('{Enter}')
    expect(submissions).toEqual(['KR'])
  })
})
