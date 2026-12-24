import type { TesDateElement } from '../element'

export function usePublicEvents(host: TesDateElement) {
  let valueOnEntering = ''

  function dispatch(name: 'input' | 'change'): void {
    const detail = { value: host.value, complete: host.complete }
    host.dispatchEvent(new CustomEvent(name, { bubbles: true, composed: true, detail }))
  }

  function announceUserEdit(): void {
    dispatch('input')
  }

  function rememberValue(): void {
    valueOnEntering = host.value
  }

  function commitChange(): void {
    if (host.value === valueOnEntering) return
    rememberValue()
    dispatch('change')
  }

  return { announceUserEdit, rememberValue, commitChange }
}
