import { foldForSearch, rankMatch } from '@teselia/shared'
import type { Country } from './countries'

const EXACT_CODE_RANK = -1
const CALLING_CODE_QUERY = /^\+?\d+$/

export function filterCountries(
  countries: readonly Country[],
  query: string,
  locale = 'en',
): Country[] {
  const compactQuery = query.replace(/\s+/g, '')
  if (compactQuery === '') return [...countries]

  if (CALLING_CODE_QUERY.test(compactQuery)) {
    const digits = compactQuery.replace('+', '')
    return countries.filter((country) => country.callingCode.startsWith(digits))
  }

  const needle = foldForSearch(query.trim(), locale)

  return countries
    .map((country) => ({ country, rank: rankCountry(country, needle, locale) }))
    .filter((match): match is { country: Country; rank: number } => match.rank !== undefined)
    .sort((a, b) => a.rank - b.rank)
    .map((match) => match.country)
}

function rankCountry(country: Country, needle: string, locale: string): number | undefined {
  if (country.code.toLowerCase() === needle) return EXACT_CODE_RANK
  return rankMatch(foldForSearch(country.name, locale), needle)
}
