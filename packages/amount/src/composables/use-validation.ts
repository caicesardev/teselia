import { computed, onBeforeUnmount, onMounted, type Ref, watchEffect } from 'vue'
import { readEntry } from '../core/amount-entry'
import { formatAmount, formatWithCurrency } from '../core/amount-format'
import { parsePlainAmount } from '../core/plain-amount'
import { type AmountProblem, findProblem } from '../core/validation'
import type { TesAmountElement } from '../element'
import type { ResolvedTesAmountProps } from '../props'

const EXAMPLE_AMOUNT = 1234.5

interface ValidationOptions {
  props: ResolvedTesAmountProps
  host: TesAmountElement
  input: Readonly<Ref<HTMLInputElement | null>>
}

export function useValidation({ props, host, input }: ValidationOptions) {
  const { state, internals } = host

  const min = computed(() => parsePlainAmount(props.min))
  const max = computed(() => parsePlainAmount(props.max))

  if (import.meta.env.DEV) {
    watchEffect(() => {
      if (props.min && !min.value) console.warn('[tes-amount] `min` must be a plain amount, such as 1234.50.')
      if (props.max && !max.value) console.warn('[tes-amount] `max` must be a plain amount, such as 1234.50.')
    })
  }

  const problem = computed(() =>
    findProblem({
      reading: readEntry(state.entry, state.format),
      decimals: state.format.decimals,
      required: props.required,
      min: min.value,
      max: max.value,
      hasCustomError: state.customError !== '',
    }),
  )

  const message = computed(() => (problem.value ? messageOf(problem.value) : ''))
  const visibleMessage = computed(() => (state.errorsVisible ? message.value : ''))

  function messageOf(found: AmountProblem): string {
    switch (found.kind) {
      case 'custom':
        return state.customError
      case 'required':
        return props.textRequired
      case 'negative':
        return props.textNegative
      case 'ambiguous':
        return props.textAmbiguous
      case 'too-many-decimals':
        return state.format.decimals === 0
          ? props.textNoDecimals
          : props.textDecimals.replaceAll('{decimals}', String(state.format.decimals))
      case 'unreadable':
        return props.textUnreadable.replaceAll('{example}', exampleAmount)
      case 'below-min':
        return props.textMin.replaceAll('{min}', () => limitText(found.limit))
      case 'above-max':
        return props.textMax.replaceAll('{max}', () => limitText(found.limit))
    }
  }

  function exampleAmount(): string {
    const example = EXAMPLE_AMOUNT.toFixed(state.format.decimals)
    return formatAmount(example, state.format)
  }

  function limitText(limit: string): string {
    return formatWithCurrency(limit, state.format, 'symbol')
  }

  function syncValidity(): void {
    if (problem.value) internals.setValidity({ [problem.value.flag]: true }, message.value, input.value ?? undefined)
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
