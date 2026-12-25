import { afterEach, describe, expect, it, vi } from 'vitest'
import { page } from 'vitest/browser'
import { TesSelectElement, define } from '../../src/index'
import {
  PROVINCES,
  errorText,
  expectNoAxeViolations,
  inputOf,
  isListOpen,
  optionElements,
  optionNamed,
  renderSelect,
  search,
  visibleOptions,
} from '../support/select'

afterEach(() => {
  document.body.innerHTML = ''
  vi.restoreAllMocks()
})

describe('<tes-select> registration', () => {
  it('auto-registers as a form-associated custom element', () => {
    expect(customElements.get('tes-select')).toBe(TesSelectElement)
    expect(TesSelectElement.formAssociated).toBe(true)
  })

  it('can be registered under a custom tag name too', () => {
    define('my-select')

    expect(customElements.get('my-select')?.prototype).toBeInstanceOf(TesSelectElement)
  })

  it('knows its form and its name', async () => {
    const el = await renderSelect('name="country"', undefined, 'form')

    expect(el.form).toBe(el.closest('form'))
    expect(el.name).toBe('country')
  })

  it('can be created from code before it is in the page', async () => {
    const el = document.createElement('tes-select') as TesSelectElement
    el.setAttribute('label', 'City')
    el.append(new Option('Sevilla', 'SE', true))
    document.body.append(el)

    await expect.poll(() => inputOf(el)?.value).toBe('Sevilla')
  })
})

describe('<tes-select> accessibility', () => {
  it('is a combobox named by its label and described by its hint', async () => {
    const el = await renderSelect('hint="Where you live"')

    await expect.element(page.getByRole('combobox', { name: 'Country', exact: true })).toBeVisible()
    expect(inputOf(el).getAttribute('aria-describedby')).toBe('hint')
    expect(inputOf(el).getAttribute('aria-expanded')).toBe('false')
  })

  it('names the list like the field, and marks the chosen and the disabled options', async () => {
    const el = await renderSelect('value="ES"')
    inputOf(el).click()

    await expect.element(page.getByRole('listbox', { name: 'Country' })).toBeVisible()
    expect(inputOf(el).getAttribute('aria-expanded')).toBe('true')
    expect(optionNamed(el, 'Spain').getAttribute('aria-selected')).toBe('true')
    expect(optionNamed(el, 'Finland').getAttribute('aria-selected')).toBe('false')
    expect(optionNamed(el, 'New Zealand').getAttribute('aria-disabled')).toBe('true')
    expect(optionNamed(el, 'Finland').hasAttribute('aria-disabled')).toBe(false)
  })

  it('names each group after its <optgroup>', async () => {
    const el = await renderSelect('', PROVINCES)
    inputOf(el).click()

    await expect.element(page.getByRole('group', { name: 'Andalusia' })).toBeVisible()
    await expect.element(page.getByRole('group', { name: 'Castile and León' })).toBeVisible()
  })

  it.each([
    ['closed and empty', '', async () => {}],
    ['open with a choice', 'value="ES"', async (el: TesSelectElement) => inputOf(el).click()],
    ['with no results', '', (el: TesSelectElement) => search(el, 'zzz')],
    ['with an error', 'required hint="Where you live"', async (el: TesSelectElement) => void el.reportValidity()],
    ['disabled', 'disabled value="ES"', async () => {}],
  ])('has no axe violations %s', async (_state, attributes, prepare) => {
    const el = await renderSelect(attributes)
    await prepare(el)
    if (attributes.startsWith('required')) await expect.poll(() => errorText(el)).not.toBe('')

    await expectNoAxeViolations(el)
  })

  it('has no axe violations with groups', async () => {
    const el = await renderSelect('', PROVINCES)
    inputOf(el).click()
    await expect.poll(() => isListOpen(el)).toBe(true)

    await expectNoAxeViolations(el)
  })

  it('warns in development when there is no label', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    document.body.innerHTML = '<tes-select></tes-select>'

    await expect.poll(() => warn.mock.calls.flat().join()).toContain('`label`')
  })
})

describe('the options', () => {
  it('are only in the page while the list is open', async () => {
    const el = await renderSelect()
    expect(optionElements(el)).toHaveLength(0)

    inputOf(el).click()
    await expect.poll(() => optionElements(el).length).toBe(7)
  })

  it('leave out the ones with an empty value', async () => {
    const el = await renderSelect('', '<option value="">Choose…</option><option>One</option><option>Two</option>')
    inputOf(el).click()

    await expect.poll(() => visibleOptions(el)).toEqual(['One', 'Two'])
  })

  it('use their label attribute, and their text as the value when there is none', async () => {
    const el = await renderSelect('value="Long text"', '<option label="Short">Long text</option>')

    expect(inputOf(el).value).toBe('Short')
    expect(el.value).toBe('Long text')
  })

  it('are followed when they arrive later, change or disappear', async () => {
    const el = await renderSelect('', '')
    inputOf(el).click()
    await expect.poll(() => isListOpen(el)).toBe(true)

    el.append(new Option('Sevilla', 'SE'), new Option('Soria', 'SO'))
    await expect.poll(() => visibleOptions(el)).toEqual(['Sevilla', 'Soria'])

    ;(el.firstElementChild as HTMLOptionElement).text = 'Seville'
    ;(el.lastElementChild as HTMLOptionElement).disabled = true
    await expect.poll(() => visibleOptions(el)).toEqual(['Seville', 'Soria'])
    await expect.poll(() => optionNamed(el, 'Soria').getAttribute('aria-disabled')).toBe('true')

    el.firstElementChild?.remove()
    await expect.poll(() => visibleOptions(el)).toEqual(['Soria'])
  })

  it('are disabled with their group', async () => {
    const el = await renderSelect('', '<optgroup label="Soon" disabled><option>One</option></optgroup><option>Two</option>')
    inputOf(el).click()

    await expect.poll(() => optionNamed(el, 'One')?.getAttribute('aria-disabled')).toBe('true')
    expect(optionNamed(el, 'Two').hasAttribute('aria-disabled')).toBe(false)
  })
})
