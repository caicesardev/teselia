import { type Announcer, useCombobox } from '@teselia/shared'
import { type ComputedRef, type Ref, computed } from 'vue'
import { type Country, type CountryCode, countryLabel } from '../core/countries'
import { filterCountries } from '../core/filter'
import type { TesPhoneState } from '../element'
import type { ResolvedTesPhoneProps } from '../props'
import type { CountryList } from './use-country-list'

export interface ListboxSection {
  key: string
  label: string | null
  countries: Country[]
}

interface CountryComboboxOptions {
  props: ResolvedTesPhoneProps
  state: TesPhoneState
  host: HTMLElement
  locale: ComputedRef<string>
  countryList: CountryList
  announcer: Announcer
  combobox: Readonly<Ref<HTMLInputElement | null>>
  popup: Readonly<Ref<HTMLElement | null>>
  onCountryPicked: () => void
}

export function useCountryCombobox(options: CountryComboboxOptions) {
  const { props, state, host, locale, countryList, announcer, combobox, popup, onCountryPicked } = options
  const { countries, suggestedCountries } = countryList

  const list = useCombobox<CountryCode>({
    host,
    input: combobox,
    popup,
    announcer,
    visibleKeys: (): CountryCode[] => visibleCountries.value.map((country) => country.code),
    selectedKey: () => state.country || null,
    selectedText: () => (selectedCountry.value ? countryLabel(selectedCountry.value) : ''),
    resultsMessage: (): string =>
      hasOptions.value
        ? props.textResults.replace('{count}', String(visibleCountries.value.length))
        : props.textNoResults,
    isReadonly: () => props.readonly ?? false,
    isDisabled: () => state.disabledByForm,
    choose: selectCountry,
  })
  const { query } = list

  const selectedCountry = computed(() => countries.value.find((country) => country.code === state.country))

  const sections = computed<ListboxSection[]>(() => {
    const isBrowsingFullList = !query.value
    if (!isBrowsingFullList || suggestedCountries.value.length === 0) {
      return [{ key: 'all', label: null, countries: filterCountries(countries.value, query.value ?? '', locale.value) }]
    }

    const suggested = suggestedCountries.value
    return [
      { key: 'suggested', label: props.textSuggested, countries: suggested },
      { key: 'others', label: null, countries: countries.value.filter((country) => !suggested.includes(country)) },
    ]
  })

  const visibleCountries = computed(() => sections.value.flatMap((section) => section.countries))
  const hasOptions = computed(() => visibleCountries.value.length > 0)

  function selectCountry(code: CountryCode): void {
    const changed = code !== state.country
    state.country = code
    list.closeAndRestoreSelection()
    if (changed) onCountryPicked()
  }

  return { ...list, hasOptions, sections, selectCountry }
}
