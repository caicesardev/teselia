import { expect } from 'vitest'
import { userEvent } from 'vitest/browser'
import type { TesAmountElement } from '../../src/index'
import '../../src/index'

export { expectNoAxeViolations } from '@teselia/shared/test'

export async function renderAmount(attributes = '', wrapperTag = 'main'): Promise<TesAmountElement> {
  const container = document.createElement(wrapperTag)
  container.innerHTML = `<tes-amount label="Monthly rent" currency="EUR" ${attributes}></tes-amount>`
  document.body.append(container)

  const el = container.querySelector('tes-amount') as TesAmountElement
  await expect.poll(() => inputOf(el)).toBeTruthy()
  return el
}

export async function renderInForm(attributes = '') {
  const el = await renderAmount(`name="rent" ${attributes}`, 'form')
  const form = el.form as HTMLFormElement
  const submissions: unknown[] = []
  form.addEventListener('submit', (event) => {
    event.preventDefault()
    submissions.push(new FormData(form).get('rent'))
  })
  const button = Object.assign(document.createElement('button'), { textContent: 'Send' })
  form.append(button)
  return { el, form, button, submissions }
}

export function inputOf(el: TesAmountElement): HTMLInputElement {
  return el.shadowRoot?.querySelector('input') as HTMLInputElement
}

export function controlOf(el: TesAmountElement): HTMLElement {
  return el.shadowRoot?.querySelector('.control') as HTMLElement
}

export function errorText(el: TesAmountElement): string {
  return el.shadowRoot?.querySelector('#error')?.textContent?.trim() ?? ''
}

export function announcement(el: TesAmountElement): string {
  return el.shadowRoot?.querySelector('[role="status"]')?.textContent?.trim() ?? ''
}

export async function typeAmount(el: TesAmountElement, text: string): Promise<void> {
  inputOf(el).focus()
  inputOf(el).select()
  await userEvent.keyboard(text || '{Backspace}')
}

export async function typeAndLeave(el: TesAmountElement, text: string): Promise<void> {
  await typeAmount(el, text)
  inputOf(el).blur()
}

export function pasteAmount(el: TesAmountElement, text: string): void {
  const input = inputOf(el)
  input.focus()
  input.select()
  input.dispatchEvent(new InputEvent('beforeinput', { bubbles: true, composed: true, inputType: 'insertFromPaste' }))
  input.value = text
  input.dispatchEvent(new InputEvent('input', { bubbles: true, composed: true, inputType: 'insertFromPaste' }))
}

export function markedText(el: TesAmountElement): string {
  const { value, selectionStart, selectionEnd } = inputOf(el)
  if (selectionStart !== selectionEnd) return `selection ${selectionStart}-${selectionEnd} of ${value}`
  return `${value.slice(0, selectionStart ?? 0)}|${value.slice(selectionStart ?? 0)}`
}

export function placeCaret(el: TesAmountElement, position: number): void {
  inputOf(el).focus()
  inputOf(el).setSelectionRange(position, position)
}
