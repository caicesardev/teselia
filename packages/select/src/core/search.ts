import { MatchRank, foldForSearch, rankMatch } from '@teselia/shared'
import type { OptionSection, SelectOption } from './options'

export interface SearchableOption {
  option: SelectOption
  label: string
  keywords: string[]
}

const APOSTROPHES = /['’]/g
const PUNCTUATION = /[^\p{L}\p{N}]+/gu
const EXACT_RANK = -1

export function toSearchable(option: SelectOption, locale: string): SearchableOption {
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
  searchables: ReadonlyMap<SelectOption, SearchableOption>,
  query: string,
  locale: string,
): OptionSection[] {
  const needle = normalizeForSearch(query, locale)
  if (!needle) return query.trim() ? [] : [...sections]

  return sections
    .map((section) => ({ ...section, options: rankedMatches(section.options) }))
    .filter((section) => section.options.length > 0)

  function rankedMatches(options: readonly SelectOption[]): SelectOption[] {
    return options
      .map((option) => ({ option, rank: rankOption(searchables.get(option), needle) }))
      .filter((match): match is { option: SelectOption; rank: number } => match.rank !== undefined)
      .sort((first, second) => first.rank - second.rank)
      .map((match) => match.option)
  }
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
