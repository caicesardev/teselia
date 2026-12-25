import { afterEach, describe, expect, it } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import {
  announcement,
  chosenButtons,
  errorText,
  highlightedOption,
  inputOf,
  isListOpen,
  leave,
  openList,
  optionNamed,
  popupOf,
  renderInForm,
  renderMultiselect,
  search,
  shownAsChosen,
  tickedOptions,
  toggleOf,
  visibleOptions,
} from '../support/multiselect'

afterEach(() => {
  document.body.innerHTML = ''
})

describe('opening the list', () => {
  it('opens with a click and with the arrows, but not with the focus', async () => {
    const el = await renderMultiselect()
    await userEvent.tab()
    expect(el.shadowRoot?.activeElement).toBe(inputOf(el))
    expect(isListOpen(el)).toBe(false)

    await userEvent.keyboard('{ArrowDown}')
    await expect.poll(() => isListOpen(el)).toBe(true)
    expect(highlightedOption(el)).toBe('Åland Islands')

    await userEvent.keyboard('{Escape}')
    await expect.poll(() => isListOpen(el)).toBe(false)
    await page.getByRole('combobox').click()
    await expect.poll(() => isListOpen(el)).toBe(true)
  })

  it('closes with the arrow at the end', async () => {
    const el = await renderMultiselect()
    toggleOf(el).click()
    await expect.poll(() => isListOpen(el)).toBe(true)
    toggleOf(el).click()
    await expect.poll(() => isListOpen(el)).toBe(false)
  })

  it('stays closed when it is read-only or disabled', async () => {
    for (const attribute of ['readonly', 'disabled']) {
      const el = await renderMultiselect(attribute)
      inputOf(el).focus()
      await userEvent.keyboard('{ArrowDown}x')
      toggleOf(el).click()
      inputOf(el).click()

      expect(isListOpen(el), attribute).toBe(false)
    }
  })
})

describe('choosing with the pointer', () => {
  it('adds several options without closing the list, and removes one with another click', async () => {
    const el = await renderMultiselect()
    await page.getByRole('combobox').click()
    await page.getByRole('option', { name: 'Spain' }).click()
    await page.getByRole('option', { name: 'Finland' }).click()

    expect(el.value).toEqual(['ES', 'FI'])
    expect(isListOpen(el)).toBe(true)
    expect(el.shadowRoot?.activeElement).toBe(inputOf(el))
    await expect.poll(() => tickedOptions(el)).toEqual(['Finland', 'Spain'])

    await page.getByRole('option', { name: 'Spain' }).click()
    expect(el.value).toEqual(['FI'])
    expect(isListOpen(el)).toBe(true)
  })

  it('ignores a click on a disabled option', async () => {
    const el = await renderMultiselect()
    await openList(el)
    optionNamed(el, 'New Zealand').click()

    expect(el.value).toEqual([])
  })

  it('keeps the results in place after choosing one of them, with the text deleted', async () => {
    const el = await renderMultiselect()
    await search(el, 'korea')
    await expect.poll(() => visibleOptions(el)).toEqual(['North Korea', 'South Korea'])
    await page.getByRole('option', { name: 'North Korea' }).click()
    await expect.poll(() => inputOf(el).value).toBe('')
    expect(visibleOptions(el)).toEqual(['North Korea', 'South Korea'])

    await page.getByRole('option', { name: 'South Korea' }).click()
    expect(el.value).toEqual(['KP', 'KR'])
  })

  it('does not move the field nor the list when options are chosen', async () => {
    const el = await renderMultiselect()
    await openList(el)
    const positions = () => [inputOf(el), popupOf(el)].map((element) => element.getBoundingClientRect().top)
    const before = positions()

    for (const name of ['Åland Islands', 'Finland', 'Netherlands', 'Spain']) {
      optionNamed(el, name).click()
      await expect.poll(() => shownAsChosen(el)).toContain(name)
      expect(positions(), name).toEqual(before)
    }
  })
})

describe('choosing with the keyboard', () => {
  it('adds the highlighted option with Enter, and removes it with Enter again', async () => {
    const el = await renderMultiselect()
    inputOf(el).focus()
    await userEvent.keyboard('{ArrowDown}{ArrowDown}{Enter}')
    expect(el.value).toEqual(['FI'])
    expect(highlightedOption(el)).toBe('Finland')

    await userEvent.keyboard('{Enter}')
    expect(el.value).toEqual([])
    expect(isListOpen(el)).toBe(true)
  })

  it('goes on from the option that was clicked', async () => {
    const el = await renderMultiselect()
    await openList(el)
    optionNamed(el, 'Finland').click()
    await userEvent.keyboard('{ArrowDown}')

    await expect.poll(() => highlightedOption(el)).toBe('Netherlands')
  })

  it('adds one after another by searching, without deleting the text by hand', async () => {
    const el = await renderMultiselect()
    await search(el, 'finl{Enter}')
    await expect.poll(() => inputOf(el).value).toBe('')
    await userEvent.keyboard('spa{Enter}')

    expect(el.value).toEqual(['FI', 'ES'])
  })

  it('adds the option written in full even when there are more results', async () => {
    const el = await renderMultiselect('', '<option>Nigeria</option><option>Niger</option>')
    await search(el, 'niger{Enter}')

    expect(el.value).toEqual(['Niger'])
  })

  it('never removes by searching, and says that it was already chosen', async () => {
    const el = await renderMultiselect()
    el.value = ['FI']
    await search(el, 'finland{Enter}')

    expect(el.value).toEqual(['FI'])
    await expect.poll(() => inputOf(el).value).toBe('')
    await expect.poll(() => announcement(el)).toBe('Already chosen: Finland')
  })

  it('does nothing with Enter after choosing by searching', async () => {
    const el = await renderMultiselect()
    await search(el, 'finl{Enter}')
    await userEvent.keyboard('{Enter}{Enter}')

    expect(el.value).toEqual(['FI'])
    expect(isListOpen(el)).toBe(true)
  })

  it('keeps searching when Enter does not say which option', async () => {
    const el = await renderMultiselect()
    await search(el, 'korea{Enter}')

    expect(el.value).toEqual([])
    expect(inputOf(el).value).toBe('korea')
  })

  it('never chooses with Tab', async () => {
    const el = await renderMultiselect()
    inputOf(el).focus()
    await userEvent.keyboard('{ArrowDown}{ArrowDown}')
    await expect.poll(() => highlightedOption(el)).toBe('Finland')
    await userEvent.tab()

    expect(el.value).toEqual([])
    await expect.poll(() => isListOpen(el)).toBe(false)
  })

  it('closes the list with Escape and keeps what was chosen', async () => {
    const el = await renderMultiselect()
    await search(el, 'finl{Enter}')
    await userEvent.keyboard('spa{Escape}')

    expect(isListOpen(el)).toBe(false)
    expect(inputOf(el).value).toBe('')
    expect(el.value).toEqual(['FI'])
  })

  it('removes nothing with Backspace, nor opens the list', async () => {
    const el = await renderMultiselect()
    el.value = ['FI', 'ES']
    inputOf(el).focus()
    await userEvent.keyboard('{Backspace}{Backspace}{Delete}')

    expect(el.value).toEqual(['FI', 'ES'])
    expect(isListOpen(el)).toBe(false)
  })
})

describe('the results after choosing', () => {
  it('go back to the whole list with Backspace', async () => {
    const el = await renderMultiselect()
    await search(el, 'korea')
    optionNamed(el, 'South Korea').click()
    await expect.poll(() => inputOf(el).value).toBe('')
    await userEvent.keyboard('{Backspace}')

    await expect.poll(() => visibleOptions(el)).toHaveLength(7)
  })

  it('go back to the whole list when it is opened again', async () => {
    const el = await renderMultiselect()
    await search(el, 'finl{Enter}')
    await userEvent.keyboard('{Escape}')
    await expect.poll(() => isListOpen(el)).toBe(false)
    await userEvent.keyboard('{ArrowDown}')

    await expect.poll(() => visibleOptions(el)).toHaveLength(7)
  })

  it('change with the next search', async () => {
    const el = await renderMultiselect()
    await search(el, 'finl{Enter}')
    await userEvent.keyboard('korea')

    await expect.poll(() => visibleOptions(el)).toEqual(['North Korea', 'South Korea'])
  })
})

describe('leaving the field', () => {
  it('adds the option written in full', async () => {
    const el = await renderMultiselect()
    el.value = ['ES']
    await search(el, 'aland islands')
    await leave(el)

    expect(el.value).toEqual(['ES', 'AX'])
    await expect.poll(() => inputOf(el).value).toBe('')
    expect(errorText(el)).toBe('')
    await expect.poll(() => announcement(el)).toBe('Added: Åland Islands. Chosen: 2')
  })

  it('keeps any other text, with an error, without changing what was chosen', async () => {
    const el = await renderMultiselect()
    el.value = ['ES']
    await search(el, 'fin')
    await leave(el)

    expect(inputOf(el).value).toBe('fin')
    expect(el.value).toEqual(['ES'])
    expect(el.validity.badInput).toBe(true)
    await expect.poll(() => errorText(el)).toBe('Choose an option from the list')
  })

  it('forgets the kept text when it is deleted, discarded with Escape or replaced by a choice', async () => {
    for (const keys of ['{Backspace}', '{Escape}', 'spa{Enter}']) {
      const el = await renderMultiselect()
      await search(el, 'fin')
      await leave(el)
      expect(el.validity.badInput, keys).toBe(true)

      inputOf(el).focus()
      await userEvent.keyboard(keys)
      await leave(el)

      expect(inputOf(el).value, keys).toBe('')
      expect(el.validity.valid, keys).toBe(true)
    }
  })

  it('goes back to the kept text with Escape', async () => {
    const el = await renderMultiselect()
    await search(el, 'fin')
    await leave(el)
    await search(el, 'xyz{Escape}')

    expect(inputOf(el).value).toBe('fin')
  })
})

describe('the chosen options', () => {
  it('are shown below the field in the order they were chosen', async () => {
    const el = await renderMultiselect()
    expect(shownAsChosen(el)).toEqual([])
    await search(el, 'spa{Enter}')
    await userEvent.keyboard('finl{Enter}')

    await expect.poll(() => shownAsChosen(el)).toEqual(['Spain', 'Finland'])
    const list = el.shadowRoot?.querySelector('.chosen-list') as HTMLElement
    expect(list.getBoundingClientRect().top).toBeGreaterThan(inputOf(el).getBoundingClientRect().bottom)
  })

  it.each([
    ['the next one', ['FI', 'NL', 'ES'], 1, 'Spain'],
    ['the previous one when it was the last', ['FI', 'NL', 'ES'], 2, 'Netherlands'],
  ])('are removed with their button, and the focus goes to %s', async (_where, value, index, focused) => {
    const el = await renderMultiselect()
    el.value = value
    await expect.poll(() => chosenButtons(el)).toHaveLength(3)
    chosenButtons(el)[index]?.focus()
    await userEvent.keyboard('{Enter}')

    expect(el.value).toEqual(value.filter((_, position) => position !== index))
    await expect.poll(() => chosenButtons(el)).toHaveLength(2)
    expect(el.shadowRoot?.activeElement?.textContent?.trim()).toBe(focused)
  })

  it('leave the focus in the field, without opening it, when there are none left', async () => {
    const el = await renderMultiselect()
    el.value = ['FI']
    await page.getByRole('button', { name: 'Remove Finland' }).click()

    expect(el.value).toEqual([])
    expect(el.shadowRoot?.activeElement).toBe(inputOf(el))
    expect(isListOpen(el)).toBe(false)
    await expect.poll(() => shownAsChosen(el)).toEqual([])
  })

  it('can be removed when they are disabled, but not chosen again', async () => {
    const el = await renderMultiselect('', '<option value="A" selected disabled>One</option><option>Two</option>')
    expect(el.value).toEqual(['A'])
    await page.getByRole('button', { name: 'Remove One' }).click()
    expect(el.value).toEqual([])

    await openList(el)
    optionNamed(el, 'One').click()
    expect(el.value).toEqual([])
  })
})

describe('announcements', () => {
  it('say what was added or removed, and how many are chosen', async () => {
    const el = await renderMultiselect()
    await search(el, 'finl{Enter}')
    await expect.poll(() => announcement(el)).toBe('Added: Finland. Chosen: 1')

    await userEvent.keyboard('{Escape}')
    await page.getByRole('button', { name: 'Remove Finland' }).click()
    await expect.poll(() => announcement(el)).toBe('Removed: Finland. Chosen: 0')
  })

  it.each([
    ['korea', 'Options available: 2'],
    ['finl', 'Option available: Finland'],
    ['zzz', 'No options found'],
  ])('after searching %s say "%s"', async (text, message) => {
    const el = await renderMultiselect()
    await search(el, text)

    await expect.poll(() => announcement(el)).toBe(message)
  })

  it('use the texts of the page', async () => {
    const el = await renderMultiselect(
      'text-added="Añadido: {option}" text-chosen-max="Elegidos: {count} de {max}" max-options="3"',
    )
    await search(el, 'finl{Enter}')

    await expect.poll(() => announcement(el)).toBe('Añadido: Finland. Elegidos: 1 de 3')
  })
})

describe('Enter and the form', () => {
  it('sends the form when the list is closed, and never while it is open', async () => {
    const { el, submissions } = await renderInForm()
    await search(el, 'finl{Enter}')
    await userEvent.keyboard('{Enter}')
    expect(submissions).toEqual([])

    await userEvent.keyboard('{Escape}{Enter}')
    expect(submissions).toEqual([['FI']])
  })
})
