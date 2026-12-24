import type { TesFileElement } from '../element'

export function usePublicEvents(host: TesFileElement): () => void {
  return function announceUserEdit(): void {
    for (const name of ['input', 'change']) {
      const detail = { files: host.files }
      host.dispatchEvent(new CustomEvent(name, { bubbles: true, composed: true, detail }))
    }
  }
}
