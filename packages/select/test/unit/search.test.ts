import { describe, expect, it } from 'vitest'
import { type SelectOption, splitIntoSections } from '../../src/core/options'
import { normalizeForSearch, searchSections, toSearchable } from '../../src/core/search'
import { optionOf } from '../support/options'

function search(options: SelectOption[], query: string, locale = 'en'): string[][] {
  const searchables = new Map(options.map((option) => [option, toSearchable(option, locale)] as const))
  return searchSections(splitIntoSections(options), searchables, query, locale).map(({ options }) =>
    options.map(({ label }) => label),
  )
}

const named = (...labels: string[]) => labels.map((label) => optionOf(label))

describe('searchSections', () => {
  it('returns everything for an empty or blank text, except when only punctuation is typed', () => {
    const options = named('Spain', 'France')
    expect(search(options, '')).toEqual([['Spain', 'France']])
    expect(search(options, '   ')).toEqual([['Spain', 'France']])
    expect(search(options, '?')).toEqual([])
  })

  it('finds any part of the name', () => {
    expect(search(named('South Korea', 'United Kingdom'), 'korea')).toEqual([['South Korea']])
    expect(search(named('South Korea', 'United Kingdom'), 'ingd')).toEqual([['United Kingdom']])
  })

  it.each([
    ['cordoba', 'Córdoba'],
    ['CÓRDOBA', 'Córdoba'],
    ['lodz', 'Łódź'],
    ['tromso', 'Tromsø'],
    ['dakovo', 'Đakovo'],
    ['strasse', 'Straße'],
    ['aero', 'Ærø'],
    ['coeur', 'Cœur'],
    ['diyarbakir', 'Diyarbakır'],
    ["cote d'ivoire", 'Côte d’Ivoire'],
    ['cote divoire', 'Côte d’Ivoire'],
    ['guinea bissau', 'Guinea-Bissau'],
  ])('finds with %s the option %s', (query, label) => {
    expect(search(named(label), query)).toEqual([[label]])
  })

  it('finds the dotted capital I in Turkish pages', () => {
    expect(search(named('İstanbul', 'Isparta'), 'istanbul', 'tr')).toEqual([['İstanbul']])
    expect(search(named('İstanbul', 'Isparta'), 'ISPARTA', 'tr')).toEqual([['Isparta']])
  })

  it('needs every typed word, in any order', () => {
    const options = named('North Korea', 'South Korea', 'South Africa')
    expect(search(options, 'korea south')).toEqual([['South Korea']])
    expect(search(options, 'south  ko')).toEqual([['South Korea']])
    expect(search(options, 'south spain')).toEqual([])
  })

  it('puts first the names that start with the text, then words, then the rest, in the order of the page', () => {
    expect(search(named('Romania', 'Isle of Man', 'Oman', 'Manila', 'Mandalay'), 'man')).toEqual([
      ['Manila', 'Mandalay', 'Isle of Man', 'Romania', 'Oman'],
    ])
  })

  it('puts an exact name before longer ones', () => {
    expect(search(named('Nigeria', 'Niger'), 'niger')).toEqual([['Niger', 'Nigeria']])
  })

  it('searches the keywords, but not the value', () => {
    const options = [
      optionOf('Netherlands', { value: 'NLD', keywords: 'Holland, Países Bajos' }),
      optionOf('New Holland'),
    ]
    expect(search(options, 'holland')).toEqual([['Netherlands', 'New Holland']])
    expect(search(options, 'paises baj')).toEqual([['Netherlands']])
    expect(search(options, 'nether holl')).toEqual([['Netherlands']])
    expect(search(options, 'nld')).toEqual([])
  })

  it('keeps the place of each group and drops the empty ones', () => {
    const group = (label: string) => ({ group: { key: label, label } })
    const options = [
      optionOf('Fuerteventura', group('Islands')),
      optionOf('Soria', group('Castile')),
      optionOf('Ventura', group('Others')),
    ]
    expect(search(options, 'ventura')).toEqual([['Fuerteventura'], ['Ventura']])
  })
})

describe('normalizeForSearch', () => {
  it('leaves plain words separated by one space', () => {
    expect(normalizeForSearch('  Saint-Étienne (Loire)  ', 'fr')).toBe('saint etienne loire')
  })
})
