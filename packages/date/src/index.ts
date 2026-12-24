import { TesDateElement } from './element'

export { TesDateElement }

export const TAG_NAME = 'tes-date'

export function define(tagName: string = TAG_NAME): void {
  if (typeof customElements === 'undefined' || customElements.get(tagName)) return

  const registryAllowsOneTagPerConstructor = class extends TesDateElement {}
  customElements.define(
    tagName,
    tagName === TAG_NAME ? TesDateElement : registryAllowsOneTagPerConstructor,
  )
}

define()

declare global {
  interface HTMLElementTagNameMap {
    'tes-date': TesDateElement
  }
}
