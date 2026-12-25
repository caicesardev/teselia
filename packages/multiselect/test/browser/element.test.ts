import { afterEach, describe, expect, it, vi } from 'vitest'
import { page } from 'vitest/browser'
import { TesMultiselectElement, define } from '../../src/index'
import {
  PROVINCES,
  countText,
  errorText,
  expectNoAxeViolations,
  inputOf,
  openList,
  optionElements,
  optionNamed,
  renderMultiselect,
  search,
  shownAsChosen,
  visibleOptions,
} from '../support/multiselect'

afterEach(() => {
  document.body.innerHTML = ''
  vi.restoreAllMocks()
})

describe('<tes-multiselect> registration', () => {
  it('auto-registers as a form-associated custom element', () => {
    expect(customElements.get('tes-multiselect')).toBe(TesMultiselectElement)
    expect(TesMultiselectElement.formAssociated).toBe(true)
  })

  it('can be registered under a custom tag name too', () => {
    define('my-multiselect')

    expect(customElements.get('my-multiselect')?.prototype).toBeInstanceOf(TesMultiselectElement)
  })

  it('can be created from code before it is in the page', async () => {
    const el = document.createElement('tes-multiselect') as TesMultiselectElement
    el.setAttribute('label', 'Cities')
    el.append(new Option('Sevilla', 'SE', true), new Option('Soria', 'SO'))
    document.body.append(el)

    await expect.poll(() => shownAsChosen(el)).toEqual(['Sevilla'])
  })
})

describe('<tes-multiselect> accessibility', () => {
  it('is a combobox described by the count, the hint and the error, in that order', async () => {
    const el = await renderMultiselect('hint="Where you have lived" max-options="1"')
    await expect.element(page.getByRole('combobox', { name: 'Countries', exact: true })).toBeVisible()
    expect(inputOf(el).getAttribute('aria-describedby')).toBe('hint')

    el.value = ['ES', 'FI']
    el.reportValidity()
    await expect.poll(() => inputOf(el).getAttribute('aria-describedby')).toBe('chosen-count hint error')
  })

  it('says that it is required without blocking the form with the inner field', async () => {
    const el = await renderMultiselect('required')

    expect(inputOf(el).getAttribute('aria-required')).toBe('true')
    expect(inputOf(el).required).toBe(false)
  })

  it('marks the list as one where several can be chosen, and the state of each option', async () => {
    const el = await renderMultiselect()
    el.value = ['ES']
    await openList(el)

    const list = page.getByRole('listbox', { name: 'Countries' })
    await expect.element(list).toBeVisible()
    expect(list.element().getAttribute('aria-multiselectable')).toBe('true')
    expect(optionNamed(el, 'Spain').getAttribute('aria-selected')).toBe('true')
    expect(optionNamed(el, 'Finland').getAttribute('aria-selected')).toBe('false')
    expect(optionNamed(el, 'New Zealand').getAttribute('aria-disabled')).toBe('true')
  })

  it('names the list of chosen options with the label and the count', async () => {
    const el = await renderMultiselect()
    el.value = ['ES', 'FI']

    await expect.element(page.getByRole('list', { name: 'Countries Chosen: 2' })).toBeVisible()
    await expect.element(page.getByRole('button', { name: 'Remove Spain' })).toBeVisible()
    expect(el.shadowRoot?.querySelectorAll('.chosen-list > li')).toHaveLength(2)
  })

  it('counts towards the maximum when there is one', async () => {
    const el = await renderMultiselect('max-options="5"')
    el.value = ['ES']

    await expect.poll(() => countText(el)).toBe('Chosen: 1 of 5')
  })

  it('accepts the maximum as a text, like Vue templates give it', async () => {
    const el = await renderMultiselect()
    el.value = ['ES']
    Object.assign(el, { maxOptions: '5' })

    await expect.poll(() => countText(el)).toBe('Chosen: 1 of 5')
  })

  it.each([
    ['closed and empty', '', async () => {}],
    ['with chosen options', '', async (el: TesMultiselectElement) => void (el.value = ['ES', 'FI'])],
    [
      'open with chosen options',
      '',
      async (el: TesMultiselectElement) => {
        el.value = ['ES', 'FI']
        await openList(el)
      },
    ],
    ['with no results', '', (el: TesMultiselectElement) => search(el, 'zzz')],
    ['with an error', 'required hint="Where you have lived"', async (el: TesMultiselectElement) => void el.reportValidity()],
    ['read-only', 'readonly', async (el: TesMultiselectElement) => void (el.value = ['ES'])],
    ['disabled', 'disabled', async (el: TesMultiselectElement) => void (el.value = ['ES'])],
  ])('has no axe violations %s', async (_state, attributes, prepare) => {
    const el = await renderMultiselect(attributes)
    await prepare(el)
    if (attributes.startsWith('required')) await expect.poll(() => errorText(el)).not.toBe('')
    await expect.poll(() => shownAsChosen(el).length).toBe(el.value.length)

    await expectNoAxeViolations(el)
  })

  it('warns in development when there is no label, or the maximum is not valid', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    document.body.innerHTML = '<tes-multiselect max-options="0"></tes-multiselect>'

    await expect.poll(() => warn.mock.calls.flat().join()).toContain('`label`')
    expect(warn.mock.calls.flat().join()).toContain('`max-options`')
  })
})

describe('the options', () => {
  it('are only in the page while the list is open', async () => {
    const el = await renderMultiselect()
    expect(optionElements(el)).toHaveLength(0)

    await openList(el)
    await expect.poll(() => optionElements(el).length).toBe(7)
  })

  it('are followed when they arrive later, change or disappear', async () => {
    const el = await renderMultiselect('', '')
    await openList(el)
    el.append(new Option('Sevilla', 'SE'), new Option('Soria', 'SO'))
    await expect.poll(() => visibleOptions(el)).toEqual(['Sevilla', 'Soria'])

    el.value = ['SE']
    ;(el.firstElementChild as HTMLOptionElement).text = 'Seville'
    await expect.poll(() => shownAsChosen(el)).toEqual(['Seville'])

    el.firstElementChild?.remove()
    await expect.poll(() => visibleOptions(el)).toEqual(['Soria'])
    await expect.poll(() => shownAsChosen(el)).toEqual([])
  })

  it('are grouped after their <optgroup>', async () => {
    const el = await renderMultiselect('', PROVINCES)
    await openList(el)

    await expect.element(page.getByRole('group', { name: 'Andalusia' })).toBeVisible()
    await expectNoAxeViolations(el)
  })
})
