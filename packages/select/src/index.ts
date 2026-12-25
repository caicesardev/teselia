import { TesSelectElement } from './element'

export { TesSelectElement }

export const TAG_NAME = 'tes-select'

export function define(tagName: string = TAG_NAME): void {
  if (typeof customElements === 'undefined' || customElements.get(tagName)) return

  const registryAllowsOneTagPerConstructor = class extends TesSelectElement {}
  customElements.define(
    tagName,
    tagName === TAG_NAME ? TesSelectElement : registryAllowsOneTagPerConstructor,
  )
}

define()

declare global {
  interface HTMLElementTagNameMap {
    'tes-select': TesSelectElement
  }
}
