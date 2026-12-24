import { formatList } from '@teselia/shared'
import { type ComputedRef, computed, onBeforeUnmount, onMounted, watchEffect } from 'vue'
import { parseIsoDate } from '../core/calendar-date'
import type { FieldName } from '../core/date-fields'
import { formatLongDate } from '../core/localized-text'
import { type DateProblem, findProblem } from '../core/validation'
import type { TesDateElement } from '../element'
import type { ResolvedTesDateProps } from '../props'

interface ValidationOptions {
  props: ResolvedTesDateProps
  host: TesDateElement
  order: ComputedRef<readonly FieldName[]>
  locale: ComputedRef<string>
  nameInSentence: (field: FieldName) => string
  inputOf: (field: FieldName) => HTMLInputElement | undefined
}

export function useValidation({ props, host, order, locale, nameInSentence, inputOf }: ValidationOptions) {
  const { state, internals } = host

  const min = computed(() => parseIsoDate(props.min))
  const max = computed(() => parseIsoDate(props.max))

  if (import.meta.env.DEV) {
    watchEffect(() => {
      if (props.min && !min.value) console.warn('[tes-date] `min` must be a real date in the format YYYY-MM-DD.')
      if (props.max && !max.value) console.warn('[tes-date] `max` must be a real date in the format YYYY-MM-DD.')
    })
  }

  const problem = computed(() =>
    findProblem({
      texts: state.texts,
      required: props.required,
      min: min.value,
      max: max.value,
      hasCustomError: state.customError !== '',
    }),
  )

  const message = computed(() => (problem.value ? messageOf(problem.value) : ''))
  const visibleMessage = computed(() => (state.errorsVisible ? message.value : ''))
  const markedFields = computed(() => new Set(state.errorsVisible ? problem.value?.fields : []))

  function messageOf({ kind, fields, lastDay }: DateProblem): string {
    switch (kind) {
      case 'custom':
        return state.customError
      case 'required':
        return props.textRequired
      case 'missing':
        return props.textMissing.replaceAll('{fields}', () => listOf(fields))
      case 'month-range':
        return props.textMonthRange
      case 'year-digits':
        return props.textYearDigits
      case 'day-range':
        return props.textDayRange.replaceAll('{max}', String(lastDay))
      case 'before-min':
        return props.textMin.replaceAll('{min}', min.value ? formatLongDate(min.value, locale.value) : '')
      case 'after-max':
        return props.textMax.replaceAll('{max}', max.value ? formatLongDate(max.value, locale.value) : '')
    }
  }

  function listOf(fields: readonly FieldName[]): string {
    const names = order.value.filter((field) => fields.includes(field)).map(nameInSentence)
    return formatList(names, locale.value)
  }

  function firstFailingInput(): HTMLInputElement | undefined {
    const field = order.value.find((name) => problem.value?.fields.includes(name))
    return field && inputOf(field)
  }

  function syncValidity(): void {
    if (problem.value) internals.setValidity({ [problem.value.flag]: true }, message.value, firstFailingInput())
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

  return { visibleMessage, markedFields, revealErrorsIfEdited }
}
