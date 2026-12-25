import type { ListOption, OptionSection } from './options'
import { MatchRank, foldForSearch, rankMatch } from './text-search'

export interface SearchableOption {
  option: ListOption
  label: string
  keywords: string[]
}

const APOSTROPHES = /['’]/g
const PUNCTUATION = /[^\p{L}\p{N}]+/gu
const EXACT_RANK = -1

export function toSearchable(option: ListOption, locale: string): SearchableOption {
  const keywords = normalizeForSearch(option.keywords, locale)
  return {
    option,
    label: normalizeForSearch(option.label, locale),
    keywords: keywords ? keywords.split(' ') : [],
  }
}

export function normalizeForSearch(text: string, locale: string): string {
  return foldForSearch(text, locale).replace(APOSTROPHES, '').replace(PUNCTUATION, ' ').trim()
}

export function searchSections(
  sections: readonly OptionSection[],
  searchables: ReadonlyMap<ListOption, SearchableOption>,
  query: string,
  locale: string,
): OptionSection[] {
  const needle = normalizeForSearch(query, locale)
  if (!needle) return query.trim() ? [] : [...sections]

  return sections
    .map((section) => ({ ...section, options: rankedMatches(section.options) }))
    .filter((section) => section.options.length > 0)

  function rankedMatches(options: readonly ListOption[]): ListOption[] {
    return options
      .map((option) => ({ option, rank: rankOption(searchables.get(option), needle) }))
      .filter((match): match is { option: ListOption; rank: number } => match.rank !== undefined)
      .sort((first, second) => first.rank - second.rank)
      .map((match) => match.option)
  }
}

export function findOptionByFullName(
  text: string,
  options: readonly ListOption[],
  locale: string,
): ListOption | undefined {
  const available = options.filter((option) => !option.disabled)
  const identical = available.filter((option) => option.label === text.trim())
  if (identical.length > 0) return onlyOneOf(identical)

  const name = normalizeForSearch(text, locale)
  return name ? onlyOneOf(available.filter((option) => normalizeForSearch(option.label, locale) === name)) : undefined
}

function onlyOneOf(options: readonly ListOption[]): ListOption | undefined {
  return options.length === 1 ? options[0] : undefined
}

function rankOption(searchable: SearchableOption | undefined, needle: string): number | undefined {
  if (!searchable) return undefined
  const { label, keywords } = searchable
  if (label === needle || keywords.includes(needle)) return EXACT_RANK
  if (label.startsWith(needle)) return MatchRank.TextStart

  const allText = [label, ...keywords].join(' ')
  const ranks = needle.split(' ').map((word) => rankMatch(allText, word))
  if (ranks.some((rank) => rank === undefined)) return undefined
  return Math.max(MatchRank.WordStart, ...(ranks as MatchRank[]))
}
