export interface OptionGroup {
  key: string
  label: string
}

export interface ListOption {
  key: string
  value: string
  label: string
  keywords: string
  disabled: boolean
  selectedByDefault: boolean
  group: OptionGroup | null
}

export interface OptionSection {
  key: string
  group: OptionGroup | null
  options: ListOption[]
}

export function findOption(options: readonly ListOption[], value: string): ListOption | undefined {
  return value ? options.find((option) => option.value === value) : undefined
}

export function splitIntoSections(options: readonly ListOption[]): OptionSection[] {
  const sections: OptionSection[] = []
  for (const option of options) {
    const last = sections.at(-1)
    if (last && last.group?.key === option.group?.key) last.options.push(option)
    else sections.push({ key: `section-${option.key}`, group: option.group, options: [option] })
  }
  return sections
}
