import { type ComputedRef, computed, watchEffect } from 'vue'
import {
  type FieldName,
  fieldsInLocaleOrder,
  fieldsInOrder,
  isFieldOrder,
  localizedFieldName,
} from '../core/date-fields'
import type { TesDateProps } from '../props'

export interface DateField {
  name: FieldName
  label: string
  autofill: string | undefined
}

export function useDateFields(props: TesDateProps, locale: ComputedRef<string>): ComputedRef<DateField[]> {
  if (import.meta.env.DEV) {
    watchEffect(() => {
      if (props.order !== undefined && !isFieldOrder(props.order)) {
        console.warn('[tes-date] `order` must be "dmy", "mdy" or "ymd". Using the order of the page language.')
      }
    })
  }

  const names = computed(() =>
    isFieldOrder(props.order) ? fieldsInOrder(props.order) : fieldsInLocaleOrder(locale.value),
  )

  function labelOf(name: FieldName): string {
    const overrides = { day: props.textDay, month: props.textMonth, year: props.textYear }
    return overrides[name] ?? localizedFieldName(name, locale.value)
  }

  return computed(() =>
    names.value.map((name) => ({
      name,
      label: labelOf(name),
      autofill: props.autocomplete === 'bday' ? `bday-${name}` : undefined,
    })),
  )
}
