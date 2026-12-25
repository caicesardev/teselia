import { TesMultiselectElement } from './element'

export { TesMultiselectElement }

export const TAG_NAME = 'tes-multiselect'

export function define(tagName: string = TAG_NAME): void {
  if (typeof customElements === 'undefined' || customElements.get(tagName)) return

  const registryAllowsOneTagPerConstructor = class extends TesMultiselectElement {}
  customElements.define(
    tagName,
    tagName === TAG_NAME ? TesMultiselectElement : registryAllowsOneTagPerConstructor,
  )
}

define()

declare global {
  interface HTMLElementTagNameMap {
    'tes-multiselect': TesMultiselectElement
  }
}
