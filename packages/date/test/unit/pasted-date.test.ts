import { describe, expect, it } from 'vitest'
import type { FieldName } from '../../src/core/date-fields'
import { parsePastedDate } from '../../src/core/pasted-date'

const DMY: FieldName[] = ['day', 'month', 'year']
const MDY: FieldName[] = ['month', 'day', 'year']
const YMD: FieldName[] = ['year', 'month', 'day']

const christmas = { year: 1990, month: 12, day: 25 }

describe('parsePastedDate with the year first', () => {
  it.each(['1990-12-25', ' 1990-12-25\n', '1990/12/25', '1990.12.25', '1990. 12. 25.', '1990年12月25日', '１９９０-１２-２５'])(
    'reads %o as year, month, day in every order',
    (text) => {
      for (const order of [DMY, MDY, YMD]) expect(parsePastedDate(text, order)).toEqual(christmas)
    },
  )

  it('keeps an impossible date, so the error can explain it', () => {
    expect(parsePastedDate('2026-02-31', DMY)).toEqual({ year: 2026, month: 2, day: 31 })
  })
})

describe('parsePastedDate with the year last', () => {
  it.each(['5/3/1990', '05/03/1990', '05.03.1990', '05-03-1990', '5 3 1990', '5. 3. 1990'])(
    'follows the order of the fields for %o',
    (text) => {
      expect(parsePastedDate(text, DMY)).toEqual({ year: 1990, month: 3, day: 5 })
      expect(parsePastedDate(text, MDY)).toEqual({ year: 1990, month: 5, day: 3 })
    },
  )

  it('does not guess between two real dates when the fields start with the year', () => {
    expect(parsePastedDate('05/03/1990', YMD)).toBeNull()
  })

  it('takes the only reading that is a real date, whatever the order', () => {
    for (const order of [DMY, MDY, YMD]) {
      expect(parsePastedDate('25/12/1990', order)).toEqual(christmas)
      expect(parsePastedDate('12/25/1990', order)).toEqual(christmas)
      expect(parsePastedDate('05/05/1990', order)).toEqual({ year: 1990, month: 5, day: 5 })
    }
  })

  it('keeps an impossible date in the order of the fields, so the error can explain it', () => {
    expect(parsePastedDate('31/02/2026', DMY)).toEqual({ year: 2026, month: 2, day: 31 })
    expect(parsePastedDate('02/31/2026', MDY)).toEqual({ year: 2026, month: 2, day: 31 })
  })

  it('reads Arabic-Indic digits with the invisible marks that browsers add to Arabic dates', () => {
    expect(parsePastedDate('٢٥\u200f/١٢\u200f/١٩٩٠', DMY)).toEqual(christmas)
  })
})

describe('parsePastedDate with something else', () => {
  it.each(['', '25', '25/12', '25/12/90', '25121990', '25 December 1990', '2026-12-25T10:00', '1.2.3.1990'])(
    'returns null for %o',
    (text) => {
      expect(parsePastedDate(text, DMY)).toBeNull()
    },
  )
})
