import { type AmountFormat, formatAmount } from './amount-format'
import { type Reading, readAmount, readAmountOfFormat } from './read-amount'

export type AmountEntry = { typed: string } | { amount: string }

export const EMPTY_ENTRY: AmountEntry = { amount: '' }

const TYPED_PREFIX = 'typed:'
const AMOUNT_PREFIX = 'amount:'

export function textOfEntry(entry: AmountEntry, format: AmountFormat): string {
  return 'typed' in entry ? entry.typed : formatAmount(entry.amount, format)
}

export function readEntry(entry: AmountEntry, format: AmountFormat): Reading {
  return 'typed' in entry ? readAmount(entry.typed, format) : readAmountOfFormat(entry.amount, format)
}

export function settledEntry(entry: AmountEntry, reading: Reading): AmountEntry {
  if (reading.kind === 'problem') return entry
  return reading.kind === 'amount' ? { amount: reading.amount } : EMPTY_ENTRY
}

export function serializeEntry(entry: AmountEntry): string {
  return 'typed' in entry ? TYPED_PREFIX + entry.typed : AMOUNT_PREFIX + entry.amount
}

export function restoreEntry(saved: string): AmountEntry {
  if (saved.startsWith(TYPED_PREFIX)) return { typed: saved.slice(TYPED_PREFIX.length) }
  if (saved.startsWith(AMOUNT_PREFIX)) return { amount: saved.slice(AMOUNT_PREFIX.length) }
  return EMPTY_ENTRY
}
