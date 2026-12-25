import { type ComputedRef, computed } from 'vue'
import { findOptionByFullName, searchSections, toSearchable } from './option-search'
import { type ListOption, splitIntoSections } from './options'

interface OptionSearchSources {
  options: () => ListOption[]
  query: () => string | null
  locale: ComputedRef<string>
}

interface ResultTexts {
  textNoResults: string
  textResult: string
  textResults: string
}

export function useOptionSearch({ options, query, locale }: OptionSearchSources) {
  const allSections = computed(() => splitIntoSections(options()))
  const searchables = computed(
    () => new Map(options().map((option) => [option, toSearchable(option, locale.value)] as const)),
  )
  const sections = computed(() => {
    const text = query()
    return text ? searchSections(allSections.value, searchables.value, text, locale.value) : allSections.value
  })
  const availableOptions = computed(() =>
    sections.value.flatMap((section) => section.options).filter((option) => !option.disabled),
  )
  const hasOptions = computed(() => sections.value.length > 0)

  function findAvailable(key: string): ListOption | undefined {
    return availableOptions.value.find((option) => option.key === key)
  }

  function intendedOption(): ListOption | undefined {
    const text = query()
    if (!text) return undefined
    const onlyResult = availableOptions.value.length === 1 ? availableOptions.value[0] : undefined
    return onlyResult ?? findOptionByFullName(text, options(), locale.value)
  }

  function describeResults(texts: Readonly<ResultTexts>): string {
    const [first, ...others] = availableOptions.value
    if (!first) return texts.textNoResults
    if (others.length === 0) return texts.textResult.replaceAll('{option}', () => first.label)
    return texts.textResults.replaceAll('{count}', String(availableOptions.value.length))
  }

  return { sections, availableOptions, hasOptions, findAvailable, intendedOption, describeResults }
}
