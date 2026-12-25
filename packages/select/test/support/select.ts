import { expect } from 'vitest'
import { userEvent } from 'vitest/browser'
import type { TesSelectElement } from '../../src/index'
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

export async function renderSelect(attributes = '', options = COUNTRIES, wrapperTag = 'main'): Promise<TesSelectElement> {
  const container = document.createElement(wrapperTag)
  container.innerHTML = `<tes-select label="Country" ${attributes}>${options}</tes-select>`
  document.body.append(container)

  const el = container.querySelector('tes-select') as TesSelectElement
  await expect.poll(() => inputOf(el)).toBeTruthy()
  return el
}

export async function renderInForm(attributes = '', options = COUNTRIES) {
  const el = await renderSelect(`name="country" ${attributes}`, options, 'form')
  const form = el.form as HTMLFormElement
  const submissions: unknown[] = []
  form.addEventListener('submit', (event) => {
    event.preventDefault()
    submissions.push(new FormData(form).get('country'))
  })
  const button = Object.assign(document.createElement('button'), { textContent: 'Send' })
  form.append(button)
  return { el, form, button, submissions }
}

export function inputOf(el: TesSelectElement): HTMLInputElement {
  return el.shadowRoot?.querySelector('input') as HTMLInputElement
}

export function toggleOf(el: TesSelectElement): HTMLElement {
  return el.shadowRoot?.querySelector('.toggle') as HTMLElement
}

export function popupOf(el: TesSelectElement): HTMLElement {
  return el.shadowRoot?.querySelector('[popover]') as HTMLElement
}

export function isListOpen(el: TesSelectElement): boolean {
  return popupOf(el).matches(':popover-open')
}

export function optionElements(el: TesSelectElement): HTMLElement[] {
  return Array.from(el.shadowRoot?.querySelectorAll<HTMLElement>('[role="option"]') ?? [])
}

export function visibleOptions(el: TesSelectElement): string[] {
  return optionElements(el).map((option) => option.textContent?.trim() ?? '')
}

export function optionNamed(el: TesSelectElement, name: string): HTMLElement {
  return optionElements(el).find((option) => option.textContent?.trim() === name) as HTMLElement
}

export function highlightedOption(el: TesSelectElement): string {
  const id = inputOf(el).getAttribute('aria-activedescendant')
  return (id && el.shadowRoot?.getElementById(id)?.textContent?.trim()) || ''
}

export function errorText(el: TesSelectElement): string {
  return el.shadowRoot?.querySelector('#error')?.textContent?.trim() ?? ''
}

export function announcement(el: TesSelectElement): string {
  return el.shadowRoot?.querySelector('[role="status"]')?.textContent?.trim() ?? ''
}

export async function search(el: TesSelectElement, text: string): Promise<void> {
  inputOf(el).focus()
  await userEvent.keyboard(text || '{Backspace}')
}

export async function leave(el: TesSelectElement): Promise<void> {
  inputOf(el).blur()
  await expect.poll(() => isListOpen(el)).toBe(false)
}

export function fillFromBrowser(el: TesSelectElement, text: string): void {
  const input = inputOf(el)
  input.value = text
  input.dispatchEvent(new InputEvent('input', { bubbles: true, composed: true, inputType: 'insertReplacementText' }))
}

export function recordEvents(el: TesSelectElement): string[] {
  const events: string[] = []
  for (const name of ['input', 'change']) {
    el.addEventListener(name, (event) => events.push(`${name}:${(event as CustomEvent).detail?.value}`))
  }
  return events
}
