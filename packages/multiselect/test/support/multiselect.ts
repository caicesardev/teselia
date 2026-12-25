import { expect } from 'vitest'
import { userEvent } from 'vitest/browser'
import type { TesMultiselectElement } from '../../src/index'
import '../../src/index'

export { expectNoAxeViolations } from '@teselia/shared/test'

export const COUNTRIES = `
  <option value="AX">Åland Islands</option>
  <option value="FI">Finland</option>
  <option value="NL" data-keywords="Holland">Netherlands</option>
  <option value="NZ" disabled>New Zealand</option>
  <option value="KP">North Korea</option>
  <option value="KR">South Korea</option>
  <option value="ES">Spain</option>
`

export const PROVINCES = `
  <optgroup label="Andalusia">
    <option value="CO">Córdoba</option>
    <option value="SE">Sevilla</option>
  </optgroup>
  <optgroup label="Castile and León">
    <option value="SG">Segovia</option>
    <option value="SO">Soria</option>
  </optgroup>
`

export async function renderMultiselect(attributes = '', options = COUNTRIES, wrapperTag = 'main'): Promise<TesMultiselectElement> {
  const container = document.createElement(wrapperTag)
  container.innerHTML = `<tes-multiselect label="Countries" ${attributes}>${options}</tes-multiselect>`
  document.body.append(container)

  const el = container.querySelector('tes-multiselect') as TesMultiselectElement
  await expect.poll(() => inputOf(el)).toBeTruthy()
  return el
}

export async function renderInForm(attributes = '', options = COUNTRIES) {
  const el = await renderMultiselect(`name="countries" ${attributes}`, options, 'form')
  const form = el.form as HTMLFormElement
  const submissions: unknown[] = []
  form.addEventListener('submit', (event) => {
    event.preventDefault()
    submissions.push(new FormData(form).getAll('countries'))
  })
  const button = Object.assign(document.createElement('button'), { textContent: 'Send' })
  form.append(button)
  return { el, form, button, submissions }
}

export function inputOf(el: TesMultiselectElement): HTMLInputElement {
  return el.shadowRoot?.querySelector('input') as HTMLInputElement
}

export function toggleOf(el: TesMultiselectElement): HTMLElement {
  return el.shadowRoot?.querySelector('.toggle') as HTMLElement
}

export function popupOf(el: TesMultiselectElement): HTMLElement {
  return el.shadowRoot?.querySelector('[popover]') as HTMLElement
}

export function isListOpen(el: TesMultiselectElement): boolean {
  return popupOf(el).matches(':popover-open')
}

export function optionElements(el: TesMultiselectElement): HTMLElement[] {
  return Array.from(el.shadowRoot?.querySelectorAll<HTMLElement>('[role="option"]') ?? [])
}

export function visibleOptions(el: TesMultiselectElement): string[] {
  return optionElements(el).map((option) => option.textContent?.trim() ?? '')
}

export function optionNamed(el: TesMultiselectElement, name: string): HTMLElement {
  return optionElements(el).find((option) => option.textContent?.trim() === name) as HTMLElement
}

export function highlightedOption(el: TesMultiselectElement): string {
  const id = inputOf(el).getAttribute('aria-activedescendant')
  return (id && el.shadowRoot?.getElementById(id)?.textContent?.trim()) || ''
}

export function errorText(el: TesMultiselectElement): string {
  return el.shadowRoot?.querySelector('#error')?.textContent?.trim() ?? ''
}

export function announcement(el: TesMultiselectElement): string {
  return el.shadowRoot?.querySelector('[role="status"]')?.textContent?.trim() ?? ''
}

export async function search(el: TesMultiselectElement, text: string): Promise<void> {
  inputOf(el).focus()
  await userEvent.keyboard(text || '{Backspace}')
}

export async function leave(el: TesMultiselectElement): Promise<void> {
  inputOf(el).blur()
  await expect.poll(() => isListOpen(el)).toBe(false)
}

export function chosenButtons(el: TesMultiselectElement): HTMLButtonElement[] {
  return Array.from(el.shadowRoot?.querySelectorAll<HTMLButtonElement>('button.chosen-option') ?? [])
}

export function shownAsChosen(el: TesMultiselectElement): string[] {
  const elements = el.shadowRoot?.querySelectorAll('.chosen-option') ?? []
  return Array.from(elements, (element) => element.textContent?.trim() ?? '')
}

export function countText(el: TesMultiselectElement): string {
  return el.shadowRoot?.querySelector('#chosen-count')?.textContent?.trim() ?? ''
}

export function tickedOptions(el: TesMultiselectElement): string[] {
  return optionElements(el)
    .filter((option) => option.getAttribute('aria-selected') === 'true')
    .map((option) => option.textContent?.trim() ?? '')
}

export async function openList(el: TesMultiselectElement): Promise<void> {
  inputOf(el).focus()
  inputOf(el).click()
  await expect.poll(() => isListOpen(el)).toBe(true)
}

export function recordEvents(el: TesMultiselectElement): string[] {
  const events: string[] = []
  for (const name of ['input', 'change']) {
    el.addEventListener(name, (event) => events.push(`${name}:${(event as CustomEvent).detail?.value.join('+')}`))
  }
  return events
}
