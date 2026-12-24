import { expect } from 'vitest'
import { userEvent } from 'vitest/browser'
import type { FieldName } from '../../src/core/date-fields'
import type { TesDateElement } from '../../src/index'
import '../../src/index'

export { expectNoAxeViolations } from '@teselia/shared/test'

export async function renderDate(attributes = '', wrapperTag = 'main'): Promise<TesDateElement> {
  const container = document.createElement(wrapperTag)
  container.innerHTML = `<tes-date label="Date of birth" ${attributes}></tes-date>`
  document.body.append(container)

  const el = container.querySelector('tes-date') as TesDateElement
  await expect.poll(() => fieldsOf(el).length).toBe(3)
  return el
}

export async function renderInForm(attributes = '') {
  const el = await renderDate(`name="birth" lang="en-GB" ${attributes}`, 'form')
  const form = el.form as HTMLFormElement
  const submissions: unknown[] = []
  form.addEventListener('submit', (event) => {
    event.preventDefault()
    submissions.push(new FormData(form).get('birth'))
  })
  const button = Object.assign(document.createElement('button'), { textContent: 'Send' })
  form.append(button)
  return { el, form, button, submissions }
}

export function fieldsOf(el: TesDateElement): HTMLInputElement[] {
  return Array.from(el.shadowRoot?.querySelectorAll('input') ?? [])
}

export function fieldOf(el: TesDateElement, name: FieldName): HTMLInputElement {
  return el.shadowRoot?.getElementById(name) as HTMLInputElement
}

export function textsOf(el: TesDateElement): string[] {
  return (['day', 'month', 'year'] as const).map((name) => fieldOf(el, name).value)
}

export function focusedField(el: TesDateElement): string | undefined {
  return el.shadowRoot?.activeElement?.id
}

export function errorText(el: TesDateElement): string {
  return el.shadowRoot?.querySelector('#error')?.textContent?.trim() ?? ''
}

export function markedFields(el: TesDateElement): string[] {
  return fieldsOf(el)
    .filter((field) => field.getAttribute('aria-invalid') === 'true')
    .map((field) => field.id)
}

export function announcement(el: TesDateElement): string {
  return el.shadowRoot?.querySelector('[role="status"]')?.textContent?.trim() ?? ''
}

export async function typeDate(el: TesDateElement, texts: Partial<Record<FieldName, string>>): Promise<void> {
  for (const [name, text] of Object.entries(texts)) {
    const field = fieldOf(el, name as FieldName)
    field.focus()
    field.select()
    await userEvent.keyboard(text || '{Backspace}')
  }
}

export function pasteText(field: HTMLInputElement, text: string): boolean {
  const event = new Event('paste', { bubbles: true, composed: true, cancelable: true })
  Object.defineProperty(event, 'clipboardData', { value: { getData: () => text } })
  return !field.dispatchEvent(event)
}
