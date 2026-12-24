import { type ComputedRef, computed, watchEffect } from 'vue'
import {
  type FieldName,
  fieldNameAsLabel,
  fieldNameInSentence,
  fieldsInLocaleOrder,
  fieldsInOrder,
  isFieldOrder,
} from '../core/date-fields'
import type { ResolvedTesDateProps } from '../props'

export interface DateField {
  name: FieldName
  label: string
  autofill: string | undefined
}

export function useDateFields(props: ResolvedTesDateProps, locale: ComputedRef<string>) {
  if (import.meta.env.DEV) {
    watchEffect(() => {
      if (props.order !== undefined && !isFieldOrder(props.order)) {
        console.warn('[tes-date] `order` must be "dmy", "mdy" or "ymd". Using the order of the page language.')
      }
    })
  }

  const order = computed(() =>
    isFieldOrder(props.order) ? fieldsInOrder(props.order) : fieldsInLocaleOrder(locale.value),
  )

  const customNames = computed(() => ({ day: props.textDay, month: props.textMonth, year: props.textYear }))

  const fields = computed<DateField[]>(() =>
    order.value.map((name) => ({
      name,
      label: customNames.value[name] ?? fieldNameAsLabel(name, locale.value),
      autofill: props.autocomplete === 'bday' ? `bday-${name}` : undefined,
    })),
  )

  function nameInSentence(name: FieldName): string {
    return customNames.value[name] ?? fieldNameInSentence(name, locale.value)
  }

  return { order, fields, nameInSentence }
}
