import { type ListOption, findOption } from '@teselia/shared'

export function defaultValuesOf(options: readonly ListOption[]): string[] {
  return uniqueValues(options.filter((option) => option.selectedByDefault).map((option) => option.value))
}

export function uniqueValues(values: Iterable<unknown> | null | undefined): string[] {
  const list = typeof values === 'string' ? [values] : Array.from(values ?? [], String)
  return [...new Set(list)].filter((value) => value !== '')
}

export function haveSameValues(first: readonly string[], second: readonly string[]): boolean {
  return first.length === second.length && first.every((value, index) => value === second[index])
}

export function findOptions(options: readonly ListOption[], values: readonly string[]): ListOption[] {
  return values.map((value) => findOption(options, value)).filter((option) => option !== undefined)
}
