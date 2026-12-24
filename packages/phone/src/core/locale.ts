import { canonicalLocale } from '@teselia/shared'
import { isSupportedCountry } from 'libphonenumber-js/min'
import type { CountryCode } from './countries'

export interface DefaultCountryOptions {
  defaultCountry?: string | null
  navigatorLanguage?: string | null
  onlyCountries?: readonly string[]
  preferredCountries?: readonly string[]
}

export function resolveDefaultCountry(options: DefaultCountryOptions): CountryCode | '' {
  const onlyCountries = normalizeCountryList(options.onlyCountries)
  const isAllowed = (code: CountryCode): boolean =>
    onlyCountries.length === 0 || onlyCountries.includes(code)

  const candidate =
    toCountryCode(options.defaultCountry) || regionOfLanguage(options.navigatorLanguage)

  if (!candidate) return ''
  if (isAllowed(candidate)) return candidate

  return normalizeCountryList(options.preferredCountries).find(isAllowed) ?? ''
}

function regionOfLanguage(language: string | null | undefined): CountryCode | '' {
  const locale = canonicalLocale(language)
  if (!locale) return ''
  const parsed = new Intl.Locale(locale)
  return toCountryCode(parsed.region ?? parsed.maximize().region)
}

function toCountryCode(value: string | null | undefined): CountryCode | '' {
  const code = value?.trim().toUpperCase() ?? ''
  return isSupportedCountry(code) ? code : ''
}

function normalizeCountryList(values: readonly string[] | undefined): CountryCode[] {
  return (values ?? []).map(toCountryCode).filter((code): code is CountryCode => code !== '')
}
