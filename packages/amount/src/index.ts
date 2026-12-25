import { TesAmountElement } from './element'

export { TesAmountElement }

export const TAG_NAME = 'tes-amount'

export function define(tagName: string = TAG_NAME): void {
  if (typeof customElements === 'undefined' || customElements.get(tagName)) return

  const registryAllowsOneTagPerConstructor = class extends TesAmountElement {}
  customElements.define(
    tagName,
    tagName === TAG_NAME ? TesAmountElement : registryAllowsOneTagPerConstructor,
  )
}

define()

declare global {
  interface HTMLElementTagNameMap {
    'tes-amount': TesAmountElement
  }
}
