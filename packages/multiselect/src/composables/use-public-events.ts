import type { TesMultiselectElement } from '../element'

export function usePublicEvents(host: TesMultiselectElement) {
  return function announceValueChange(): void {
    for (const name of ['input', 'change']) {
      host.dispatchEvent(new CustomEvent(name, { bubbles: true, composed: true, detail: { value: host.value } }))
    }
  }
}
