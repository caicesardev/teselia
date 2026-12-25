import { type ComputedRef, type Ref, computed, onBeforeUnmount, onMounted, watchEffect } from 'vue'
import { findProblem } from '../core/validation'
import type { TesMultiselectElement } from '../element'
import type { ResolvedTesMultiselectProps } from '../props'

interface ValidationOptions {
  props: ResolvedTesMultiselectProps
  host: TesMultiselectElement
  input: Readonly<Ref<HTMLInputElement | null>>
  maxOptions: ComputedRef<number | null>
}

export function useValidation({ props, host, input, maxOptions }: ValidationOptions) {
  const { state, internals } = host

  const problem = computed(() =>
    findProblem({
      hasCustomError: state.customError !== '',
      hasUnknownText: state.unknownText !== '',
      chosenCount: host.value.length,
      maxOptions: maxOptions.value,
      required: props.required,
    }),
  )

  const message = computed(() => {
    switch (problem.value) {
      case 'customError':
        return state.customError
      case 'badInput':
        return props.textUnknown
      case 'tooLong':
        return props.textMaxOptions.replaceAll('{max}', String(maxOptions.value))
      case 'valueMissing':
        return props.textRequired
      default:
        return ''
    }
  })

  const visibleMessage = computed(() => (state.errorsVisible ? message.value : ''))

  function syncValidity(): void {
    if (problem.value) internals.setValidity({ [problem.value]: true }, message.value, input.value ?? undefined)
    else internals.setValidity({})
  }

  function revealErrors(): void {
    state.errorsVisible = true
  }

  function revealErrorsIfEdited(): void {
    if (state.edited) revealErrors()
  }

  watchEffect(syncValidity, { flush: 'sync' })
  onMounted(() => host.addEventListener('invalid', revealErrors))
  onBeforeUnmount(() => host.removeEventListener('invalid', revealErrors))

  return { visibleMessage, revealErrorsIfEdited }
}
