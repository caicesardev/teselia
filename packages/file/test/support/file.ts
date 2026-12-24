import { expect } from 'vitest'
import type { TesFileElement } from '../../src/index'
import '../../src/index'

export { expectNoAxeViolations } from '@teselia/shared/test'

export async function renderFile(attributes = '', wrapperTag = 'main'): Promise<TesFileElement> {
  const container = document.createElement(wrapperTag)
  container.innerHTML = `<tes-file label="Attachments" ${attributes}></tes-file>`
  document.body.append(container)

  const el = container.querySelector('tes-file') as TesFileElement
  await expect.poll(() => chooseButton(el)).toBeTruthy()
  return el
}

export async function renderInForm(attributes = '') {
  const el = await renderFile(`name="docs" ${attributes}`, 'form')
  const form = el.form as HTMLFormElement
  const submissions: string[][] = []
  form.addEventListener('submit', (event) => {
    event.preventDefault()
    submissions.push(submittedNames(form))
  })
  const button = Object.assign(document.createElement('button'), { textContent: 'Send' })
  form.append(button)
  return { el, form, button, submissions }
}

export function submittedNames(form: HTMLFormElement): string[] {
  return new FormData(form).getAll('docs').map((entry) => (entry as File).name)
}

export function fileOf(name: string, { size = 10, type = '', lastModified = 1 } = {}): File {
  return new File(['x'.repeat(size)], name, { type, lastModified })
}

export function chooseButton(el: TesFileElement): HTMLButtonElement {
  return el.shadowRoot?.querySelector('#choose') as HTMLButtonElement
}

export function pickerOf(el: TesFileElement): HTMLInputElement {
  return el.shadowRoot?.querySelector('input') as HTMLInputElement
}

export function shadowElement(el: TesFileElement, selector: string): HTMLElement {
  return el.shadowRoot?.querySelector(selector) as HTMLElement
}

export function rowsOf(el: TesFileElement): HTMLElement[] {
  return [...(el.shadowRoot?.querySelectorAll<HTMLElement>('.file') ?? [])]
}

export function removeButtons(el: TesFileElement): HTMLButtonElement[] {
  return [...(el.shadowRoot?.querySelectorAll<HTMLButtonElement>('.remove') ?? [])]
}

export function shownNames(el: TesFileElement): string[] {
  return rowsOf(el).map((row) => row.querySelector('.file-name')?.textContent ?? '')
}

export function fileErrors(el: TesFileElement): string[] {
  return rowsOf(el).map((row) => row.querySelector('.file-error')?.textContent?.trim() ?? '')
}

export function errorText(el: TesFileElement): string {
  return shadowElement(el, '#error').textContent?.trim() ?? ''
}

export function noticeTexts(el: TesFileElement): string[] {
  return [...(el.shadowRoot?.querySelectorAll('.notice p') ?? [])].map((notice) => notice.textContent ?? '')
}

export function announcement(el: TesFileElement): string {
  return shadowElement(el, '[role="status"]').textContent?.trim() ?? ''
}

export function chooseFiles(el: TesFileElement, ...files: File[]): void {
  const transfer = new DataTransfer()
  for (const file of files) transfer.items.add(file)
  const picker = pickerOf(el)
  picker.files = transfer.files
  picker.dispatchEvent(new Event('input', { bubbles: true, composed: true }))
  picker.dispatchEvent(new Event('change', { bubbles: true }))
}

interface DraggedItem {
  kind: 'file' | 'string'
  file?: File
  folder?: boolean
}

export const dragged = (...files: File[]): DraggedItem[] => files.map((file) => ({ kind: 'file', file }))
export const draggedFolder: DraggedItem = { kind: 'file', file: new File([], 'folder'), folder: true }
export const draggedText: DraggedItem = { kind: 'string' }

export function drag(target: Element, type: 'dragenter' | 'dragover' | 'dragleave' | 'drop', items: DraggedItem[]) {
  const event = new Event(type, { bubbles: true, composed: true, cancelable: true })
  const dataTransfer = {
    types: [...new Set(items.map((item) => (item.kind === 'file' ? 'Files' : 'text/plain')))],
    dropEffect: 'move',
    items: items.map(({ kind, file, folder = false }) => ({
      kind,
      getAsFile: () => file ?? null,
      webkitGetAsEntry: () => (file ? { isDirectory: folder } : null),
    })),
  }
  Object.defineProperty(event, 'dataTransfer', { value: dataTransfer })
  target.dispatchEvent(event)
  return { handled: event.defaultPrevented, dropEffect: dataTransfer.dropEffect }
}
