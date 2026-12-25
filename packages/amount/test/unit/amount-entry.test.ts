import { describe, expect, it } from 'vitest'
import {
  type AmountEntry,
  EMPTY_ENTRY,
  readEntry,
  restoreEntry,
  serializeEntry,
  settledEntry,
  textOfEntry,
} from '../../src/core/amount-entry'
import { formatOf } from '../support/format'

const settle = (entry: AmountEntry, locale: string) => settledEntry(entry, readEntry(entry, formatOf(locale)))

describe('textOfEntry', () => {
  it('shows what is typed as it is, and a settled amount like the language does', () => {
    expect(textOfEntry({ typed: '1234,5' }, formatOf('en'))).toBe('1234,5')
    expect(textOfEntry({ amount: '1234.5' }, formatOf('en'))).toBe('1,234.50')
  })

  it('shows every digit of an amount that is too large', () => {
    expect(textOfEntry({ amount: '12345678901234567891' }, formatOf('en'))).toBe('12,345,678,901,234,567,891.00')
  })
})

describe('readEntry', () => {
  it('reads what is typed in the page language, and a settled amount never', () => {
    expect(readEntry({ typed: '1.234' }, formatOf('es'))).toMatchObject({ amount: '1234.00' })
    expect(readEntry({ amount: '1.234' }, formatOf('es'))).toEqual({ kind: 'problem', problem: 'too-many-decimals' })
  })
})

describe('settledEntry', () => {
  it('keeps the amount, and forgets how it was typed', () => {
    expect(settle({ typed: '12,5' }, 'es')).toEqual({ amount: '12.50' })
  })

  it('keeps a text that cannot be read', () => {
    expect(settle({ typed: '12 dollars' }, 'es')).toEqual({ typed: '12 dollars' })
  })

  it('is empty for a text of spaces', () => {
    expect(settle({ typed: '  ' }, 'es')).toEqual(EMPTY_ENTRY)
  })
})

describe('saving and restoring', () => {
  it.each<AmountEntry>([{ typed: 'amount:1' }, { typed: '' }, { amount: '12.50' }, EMPTY_ENTRY])(
    'gives back %o',
    (entry) => {
      expect(restoreEntry(serializeEntry(entry))).toEqual(entry)
    },
  )

  it('ignores a state it did not save', () => {
    expect(restoreEntry('12.50')).toEqual(EMPTY_ENTRY)
  })
})
