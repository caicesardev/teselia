import { type Ref, computed, onBeforeUnmount, onMounted, watchEffect } from 'vue'
import { findProblem } from '../core/validation'
import type { TesSelectElement } from '../element'
import type { ResolvedTesSelectProps } from '../props'

interface ValidationOptions {
  props: ResolvedTesSelectProps
  host: TesSelectElement
  input: Readonly<Ref<HTMLInputElement | null>>
}

export function useValidation({ props, host, input }: ValidationOptions) {
  const { state, internals } = host

  const problem = computed(() =>
    findProblem({
      hasCustomError: state.customError !== '',
      hasUnknownText: 'unknownText' in host.choice,
      hasValue: host.value !== '',
      required: props.required,
    }),
  )

  const message = computed(() => {
    switch (problem.value) {
      case 'customError':
        return state.customError
      case 'badInput':
        return props.textUnknown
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
