import type { SelectOption } from '../../src/core/options'

export function optionOf(label: string, overrides: Partial<SelectOption> = {}): SelectOption {
  return {
    key: label,
    value: label,
    label,
    keywords: '',
    disabled: false,
    selectedByDefault: false,
    group: null,
    ...overrides,
  }
}
