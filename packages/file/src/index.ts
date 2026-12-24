import { TesFileElement } from './element'

export { TesFileElement }

export const TAG_NAME = 'tes-file'

export function define(tagName: string = TAG_NAME): void {
  if (typeof customElements === 'undefined' || customElements.get(tagName)) return

  const registryAllowsOneTagPerConstructor = class extends TesFileElement {}
  customElements.define(
    tagName,
    tagName === TAG_NAME ? TesFileElement : registryAllowsOneTagPerConstructor,
  )
}

define()

declare global {
  interface HTMLElementTagNameMap {
    'tes-file': TesFileElement
  }
}
