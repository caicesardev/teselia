import { positiveIntegerOrNull } from '@teselia/shared'
import { type ComputedRef, computed, watchEffect } from 'vue'
import type { ResolvedTesMultiselectProps } from '../props'

export function useMaxOptions(props: ResolvedTesMultiselectProps): ComputedRef<number | null> {
  const maxOptions = computed(() => positiveIntegerOrNull(props.maxOptions))

  if (import.meta.env.DEV) {
    watchEffect(() => {
      if (props.maxOptions !== undefined && maxOptions.value === null) {
        console.warn('[tes-multiselect] `max-options` must be a whole number greater than 0.')
      }
    })
  }

  return maxOptions
}
