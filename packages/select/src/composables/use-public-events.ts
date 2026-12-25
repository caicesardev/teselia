import type { TesSelectElement } from '../element'

export function usePublicEvents(host: TesSelectElement) {
  return function announceValueChange(change: () => void): void {
    const previous = host.value
    change()
    if (host.value === previous) return

    for (const name of ['input', 'change']) {
      host.dispatchEvent(new CustomEvent(name, { bubbles: true, composed: true, detail: { value: host.value } }))
    }
  }
}
