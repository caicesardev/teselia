import { expect } from 'vitest'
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

export function fieldsOf(el: TesDateElement): HTMLInputElement[] {
  return Array.from(el.shadowRoot?.querySelectorAll('input') ?? [])
}
