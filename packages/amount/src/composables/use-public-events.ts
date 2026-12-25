import { textOfEntry } from '../core/amount-entry'
import type { TesAmountElement } from '../element'

export function usePublicEvents(host: TesAmountElement) {
  let contentOnEntering = ''

  function dispatch(name: 'input' | 'change'): void {
    host.dispatchEvent(new CustomEvent(name, { bubbles: true, composed: true, detail: { value: host.value } }))
  }

  function announceUserEdit(): void {
    dispatch('input')
  }

  function currentContent(): string {
    return host.value || textOfEntry(host.state.entry, host.state.format)
  }

  function rememberContent(): void {
    contentOnEntering = currentContent()
  }

  function commitChange(): void {
    if (currentContent() === contentOnEntering) return
    rememberContent()
    dispatch('change')
  }

  return { announceUserEdit, rememberContent, commitChange }
}
