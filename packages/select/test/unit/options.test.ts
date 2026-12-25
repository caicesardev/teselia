import { describe, expect, it } from 'vitest'
import { type ListOption, findOption, splitIntoSections } from '@teselia/shared'
import { defaultValueOf } from '../../src/core/choice'
import { optionOf } from '../support/options'

const andalusia = { key: 'g1', label: 'Andalusia' }
const castile = { key: 'g2', label: 'Castile and León' }

describe('findOption', () => {
  const options = [optionOf('Spain', { value: 'ES' }), optionOf('France', { value: 'FR' })]

  it('finds the option with that value', () => {
    expect(findOption(options, 'FR')?.label).toBe('France')
  })

  it('finds nothing for an unknown or empty value', () => {
    expect(findOption(options, 'PT')).toBeUndefined()
    expect(findOption([{ ...options[0], value: '' } as ListOption], '')).toBeUndefined()
  })
})

describe('defaultValueOf', () => {
  it('is the value of the option marked as selected', () => {
    expect(defaultValueOf([optionOf('Spain'), optionOf('France', { selectedByDefault: true })])).toBe('France')
  })

  it('is empty when no option is marked, instead of the first one', () => {
    expect(defaultValueOf([optionOf('Spain'), optionOf('France')])).toBe('')
  })
})

describe('splitIntoSections', () => {
  const describeSections = (options: ListOption[]) =>
    splitIntoSections(options).map(({ group, options }) => [group?.label ?? null, options.map(({ label }) => label)])

  it('puts options without a group in one section', () => {
    expect(describeSections([optionOf('Spain'), optionOf('France')])).toEqual([[null, ['Spain', 'France']]])
  })

  it('keeps the order of the page when groups and loose options are mixed', () => {
    expect(
      describeSections([
        optionOf('Online'),
        optionOf('Sevilla', { group: andalusia }),
        optionOf('Córdoba', { group: { ...andalusia } }),
        optionOf('Soria', { group: castile }),
        optionOf('Abroad'),
      ]),
    ).toEqual([
      [null, ['Online']],
      ['Andalusia', ['Sevilla', 'Córdoba']],
      ['Castile and León', ['Soria']],
      [null, ['Abroad']],
    ])
  })

  it('does not merge two groups with the same title', () => {
    expect(
      describeSections([
        optionOf('One', { group: { key: 'a', label: 'Same' } }),
        optionOf('Two', { group: { key: 'b', label: 'Same' } }),
      ]),
    ).toHaveLength(2)
  })

  it('has no sections without options', () => {
    expect(splitIntoSections([])).toEqual([])
  })
})
