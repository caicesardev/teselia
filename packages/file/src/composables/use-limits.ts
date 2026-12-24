import { computed, watchEffect } from 'vue'
import { isValidToken, splitAccept } from '../core/accept'
import type { ResolvedTesFileProps } from '../props'

export function useLimits(props: ResolvedTesFileProps) {
  const maxSize = computed(() => positiveIntegerOrNull(props.maxSize))
  const maxFiles = computed(() => (props.multiple ? positiveIntegerOrNull(props.maxFiles) : null))

  if (import.meta.env.DEV) {
    watchEffect(() => {
      const invalidTokens = splitAccept(props.accept).filter((token) => !isValidToken(token))
      if (invalidTokens.length > 0) {
        console.warn(`[tes-file] \`accept\` ignores "${invalidTokens.join(', ')}". Use ".pdf", "application/pdf" or "image/*".`)
      }
      if (props.maxSize !== undefined && maxSize.value === null) {
        console.warn('[tes-file] `max-size` must be a whole number of bytes, such as 5000000.')
      }
      if (props.maxFiles !== undefined && maxFiles.value === null) {
        console.warn('[tes-file] `max-files` must be a whole number greater than 0, together with `multiple`.')
      }
    })
  }

  return { maxSize, maxFiles }
}

function positiveIntegerOrNull(value: number | undefined): number | null {
  return Number.isInteger(value) && Number(value) > 0 ? Number(value) : null
}
