import { describe, expect, it } from 'vitest'
import { choiceFromAutofill, choiceFromText, restoreChoice, serializeChoice } from '../../src/core/choice'
import { optionOf } from '../support/options'

const options = [
  optionOf('Córdoba', { value: 'CO' }),
  optionOf('Barcelona', { value: 'B' }),
  optionOf('Ceuta', { value: 'CE', disabled: true }),
  optionOf('Santiago', { value: 'S1' }),
  optionOf('Santiago', { value: 'S2' }),
  optionOf('Peru', { value: 'P1' }),
  optionOf('Perú', { value: 'P2' }),
]
const leaveWith = (text: string) => choiceFromText(text, options, 'en')

describe('choiceFromText', () => {
  it('chooses the option with that full name, ignoring case, accents and spaces around', () => {
    expect(leaveWith(' cordoba ')).toEqual({ value: 'CO' })
  })

  it('has no option for an empty text', () => {
    expect(leaveWith('')).toEqual({ value: '' })
    expect(leaveWith('  ')).toEqual({ value: '' })
  })

  it.each(['Barc', 'Lisbon', 'Ceuta', 'Santiago', '?'])('keeps the text of %s without choosing', (text) => {
    expect(leaveWith(text)).toEqual({ unknownText: text })
  })

  it('tells apart names that only differ in accents when they are written exactly', () => {
    expect(leaveWith('Perú')).toEqual({ value: 'P2' })
    expect(leaveWith('PERU')).toEqual({ unknownText: 'PERU' })
  })
})

describe('choiceFromAutofill', () => {
  it('also accepts the exact value of an option that can be chosen', () => {
    expect(choiceFromAutofill('B', options, 'en')).toEqual({ value: 'B' })
    expect(choiceFromAutofill('barcelona', options, 'en')).toEqual({ value: 'B' })
    expect(choiceFromAutofill('CE', options, 'en')).toEqual({ unknownText: 'CE' })
  })
})

describe('restoreChoice', () => {
  it.each([{ value: 'text:CO' }, { value: '' }, { unknownText: 'value:Barc' }])('brings back %o', (choice) => {
    expect(restoreChoice(serializeChoice(choice))).toEqual(choice)
  })

  it('reads a text without a mark as a value', () => {
    expect(restoreChoice('ES')).toEqual({ value: 'ES' })
  })
})
