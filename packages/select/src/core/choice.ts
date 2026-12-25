import { type ListOption, findOptionByFullName } from '@teselia/shared'

export type Choice = { value: string } | { unknownText: string }

const VALUE_PREFIX = 'value:'
const TEXT_PREFIX = 'text:'

export const NO_CHOICE: Choice = { value: '' }

export function defaultValueOf(options: readonly ListOption[]): string {
  return options.find((option) => option.selectedByDefault)?.value ?? ''
}

export function choiceFromText(text: string, options: readonly ListOption[], locale: string): Choice {
  if (!text.trim()) return NO_CHOICE
  const option = findOptionByFullName(text, options, locale)
  return option ? { value: option.value } : { unknownText: text }
}

export function choiceFromAutofill(text: string, options: readonly ListOption[], locale: string): Choice {
  const option = options.find((candidate) => !candidate.disabled && candidate.value === text.trim())
  return option ? { value: option.value } : choiceFromText(text, options, locale)
}

export function serializeChoice(choice: Choice): string {
  return 'value' in choice ? VALUE_PREFIX + choice.value : TEXT_PREFIX + choice.unknownText
}

export function restoreChoice(saved: string): Choice {
  if (saved.startsWith(TEXT_PREFIX)) return { unknownText: saved.slice(TEXT_PREFIX.length) }
  return { value: saved.startsWith(VALUE_PREFIX) ? saved.slice(VALUE_PREFIX.length) : saved }
}
