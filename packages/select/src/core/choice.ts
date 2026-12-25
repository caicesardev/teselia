import type { SelectOption } from './options'
import { normalizeForSearch } from './search'

export type Choice = { value: string } | { unknownText: string }

const VALUE_PREFIX = 'value:'
const TEXT_PREFIX = 'text:'

export const NO_CHOICE: Choice = { value: '' }

export function choiceFromText(text: string, options: readonly SelectOption[], locale: string): Choice {
  if (!text.trim()) return NO_CHOICE
  const option = findOptionByFullName(text, options, locale)
  return option ? { value: option.value } : { unknownText: text }
}

export function choiceFromAutofill(text: string, options: readonly SelectOption[], locale: string): Choice {
  const option = options.find((candidate) => !candidate.disabled && candidate.value === text.trim())
  return option ? { value: option.value } : choiceFromText(text, options, locale)
}

export function findOptionByFullName(
  text: string,
  options: readonly SelectOption[],
  locale: string,
): SelectOption | undefined {
  const available = options.filter((option) => !option.disabled)
  const identical = available.filter((option) => option.label === text.trim())
  if (identical.length > 0) return onlyOneOf(identical)

  const name = normalizeForSearch(text, locale)
  return name ? onlyOneOf(available.filter((option) => normalizeForSearch(option.label, locale) === name)) : undefined
}

export function serializeChoice(choice: Choice): string {
  return 'value' in choice ? VALUE_PREFIX + choice.value : TEXT_PREFIX + choice.unknownText
}

export function restoreChoice(saved: string): Choice {
  if (saved.startsWith(TEXT_PREFIX)) return { unknownText: saved.slice(TEXT_PREFIX.length) }
  return { value: saved.startsWith(VALUE_PREFIX) ? saved.slice(VALUE_PREFIX.length) : saved }
}

function onlyOneOf(options: readonly SelectOption[]): SelectOption | undefined {
  return options.length === 1 ? options[0] : undefined
}
