import { describe, expect, it } from 'vitest'
import { defaultValuesOf, findOptions, haveSameValues, uniqueValues } from '../../src/core/chosen-values'
import { optionOf } from '../support/options'

describe('uniqueValues', () => {
  it('keeps the order, counts repeated values once and leaves out the empty ones', () => {
    expect(uniqueValues(['fr', 'es', 'fr', ''])).toEqual(['fr', 'es'])
  })

  it('takes a text as one value, and nothing as an empty list', () => {
    expect(uniqueValues('es')).toEqual(['es'])
    expect(uniqueValues('')).toEqual([])
    expect(uniqueValues(null)).toEqual([])
    expect(uniqueValues(undefined)).toEqual([])
  })

  it('turns numbers into texts', () => {
    expect(uniqueValues([1, 2, '1'])).toEqual(['1', '2'])
  })
})

describe('defaultValuesOf', () => {
  it('has the options marked as selected, in the order of the page', () => {
    const options = [
      optionOf('Arabic', { selectedByDefault: true }),
      optionOf('French'),
      optionOf('Spanish', { selectedByDefault: true }),
    ]
    expect(defaultValuesOf(options)).toEqual(['Arabic', 'Spanish'])
  })
})

describe('haveSameValues', () => {
  it('compares the values and their order', () => {
    expect(haveSameValues(['a', 'b'], ['a', 'b'])).toBe(true)
    expect(haveSameValues(['a', 'b'], ['b', 'a'])).toBe(false)
    expect(haveSameValues(['a'], ['a', 'b'])).toBe(false)
  })
})

describe('findOptions', () => {
  it('follows the order of the values and leaves out the ones without an option', () => {
    const options = [optionOf('Arabic'), optionOf('French'), optionOf('Spanish')]
    expect(findOptions(options, ['Spanish', 'Welsh', 'Arabic']).map(({ label }) => label)).toEqual(['Spanish', 'Arabic'])
  })
})
