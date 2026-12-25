import type { ListOption } from '@teselia/shared'

export function optionOf(label: string, overrides: Partial<ListOption> = {}): ListOption {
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
