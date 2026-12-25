import { toAsciiDigits } from '@teselia/shared'
import { type AmountFormat, withoutBidiControls } from './amount-format'
import { decimalsOf, isExact, joinAmount, withDecimals } from './plain-amount'

export type ReadingProblem = 'negative' | 'ambiguous' | 'too-many-decimals' | 'too-large' | 'unreadable'

export type Reading =
  | { kind: 'empty' }
  | { kind: 'amount'; amount: string; interpreted: boolean }
  | { kind: 'problem'; problem: ReadingProblem }

interface Separators {
  decimal: string
  group: string
}

const EMPTY: Reading = { kind: 'empty' }
const DIGITS = /^\d*$/
const MINUS = /^[-\u2212\u2013]/
const FULL_WIDTH_CHARACTERS = /[\uff01-\uff5e\uffe0-\uffe6]/g
const APOSTROPHES = /['\u2019]/g
const SPACES = /\s+/g
const ARABIC_DECIMAL = '\u066b'
const ARABIC_GROUP = '\u066c'
const POINTS_AND_COMMAS = /[.,]/g
const WHOLE_THAT_CAN_BE_GROUPED = /^[1-9]\d{0,2}$/

export function readAmount(text: string, format: AmountFormat): Reading {
  const plain = plainCharacters(text).trim()
  if (!plain) return EMPTY

  const withoutCurrency = stripCurrency(plain, format.currencyMarks)
  if (!MINUS.test(withoutCurrency)) return readUnsigned(withoutCurrency, format)

  const unsigned = readUnsigned(stripCurrency(withoutCurrency.slice(1).trim(), format.currencyMarks), format)
  return problem(unsigned.kind === 'amount' ? 'negative' : 'unreadable')
}

export function readAmountOfFormat(amount: string, { decimals }: AmountFormat): Reading {
  if (!amount) return EMPTY
  return checkedAmount(amount, decimals, false)
}

function readUnsigned(text: string, format: AmountFormat): Reading {
  const separators = findSeparators(text, format)
  if (separators === 'ambiguous') return problem('ambiguous')

  const [whole = '', fraction = '', ...rest] = separators.decimal ? text.split(separators.decimal) : [text]
  const digits = ungroupedDigits(whole, separators.group)
  if (digits === null || rest.length > 0 || !DIGITS.test(fraction) || !(digits || fraction)) return problem('unreadable')
  if (fraction.length > format.decimals) return problem('too-many-decimals')

  const isGrouped = digits !== whole
  const usesForeignDecimal = separators.decimal !== '' && separators.decimal !== format.decimalSeparator
  return checkedAmount(joinAmount(digits || '0', fraction), format.decimals, isGrouped || usesForeignDecimal)
}

function checkedAmount(amount: string, decimals: number, interpreted: boolean): Reading {
  if (decimalsOf(amount) > decimals) return problem('too-many-decimals')
  if (!isExact(amount, decimals)) return problem('too-large')
  return { kind: 'amount', amount: withDecimals(amount, decimals), interpreted }
}

function findSeparators(text: string, format: AmountFormat): Separators | 'ambiguous' {
  if (text.includes(ARABIC_DECIMAL) || text.includes(ARABIC_GROUP)) {
    return { decimal: ARABIC_DECIMAL, group: ARABIC_GROUP }
  }

  const marks = text.match(POINTS_AND_COMMAS) ?? []
  const last = marks.at(-1) ?? ''
  const unmistakableGroup = [' ', "'"].find((separator) => text.includes(separator))
  if (unmistakableGroup) return { decimal: last, group: unmistakableGroup }

  const other = marks.find((mark) => mark !== last)
  if (other) return { decimal: last, group: other }
  if (marks.length > 1) return { decimal: '', group: last }
  return last ? findRoleOfSingleMark(text, last, format) : { decimal: '', group: '' }
}

function findRoleOfSingleMark(text: string, mark: string, format: AmountFormat): Separators | 'ambiguous' {
  const decimal = { decimal: mark, group: '' }
  const [whole = '', rest = ''] = text.split(mark)
  const couldBeThousands = rest.length === 3 && WHOLE_THAT_CAN_BE_GROUPED.test(whole)

  if (!couldBeThousands || mark === format.decimalSeparator) return decimal
  if (mark === format.groupSeparator && format.decimals < 3) return { decimal: '', group: mark }
  return 'ambiguous'
}

function ungroupedDigits(whole: string, group: string): string | null {
  if (DIGITS.test(whole)) return whole
  if (!group) return null

  const groups = whole.split(group)
  const isGroupedByThousands = groups.every((digits, index) =>
    index === 0 ? WHOLE_THAT_CAN_BE_GROUPED.test(digits) : /^\d{3}$/.test(digits),
  )
  const isGroupedLikeInIndia = groups.every((digits, index) => {
    if (index === groups.length - 1) return /^\d{3}$/.test(digits)
    return index === 0 ? /^[1-9]\d?$/.test(digits) : /^\d{2}$/.test(digits)
  })
  return isGroupedByThousands || isGroupedLikeInIndia ? groups.join('') : null
}

function stripCurrency(text: string, marks: readonly string[]): string {
  const lowerCased = text.toLowerCase()
  for (const mark of marks) {
    const lowerCasedMark = mark.toLowerCase()
    if (lowerCased.startsWith(lowerCasedMark)) return text.slice(mark.length).trim()
    if (lowerCased.endsWith(lowerCasedMark)) return text.slice(0, -mark.length).trim()
  }
  return text
}

function plainCharacters(text: string): string {
  const halfWidth = text.replace(FULL_WIDTH_CHARACTERS, (character) => character.normalize('NFKC'))
  return toAsciiDigits(withoutBidiControls(halfWidth)).replace(APOSTROPHES, "'").replace(SPACES, ' ')
}

function problem(kind: ReadingProblem): Reading {
  return { kind: 'problem', problem: kind }
}
