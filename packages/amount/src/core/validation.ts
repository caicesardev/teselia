import { largestExactAmount } from './plain-amount'
import type { Reading, ReadingProblem } from './read-amount'

export type AmountValidityFlag = 'customError' | 'valueMissing' | 'badInput' | 'rangeUnderflow' | 'rangeOverflow'

export type AmountProblem =
  | { kind: 'custom'; flag: 'customError' }
  | { kind: 'required'; flag: 'valueMissing' }
  | { kind: Exclude<ReadingProblem, 'too-large'>; flag: 'badInput' }
  | { kind: 'below-min'; flag: 'rangeUnderflow'; limit: string }
  | { kind: 'above-max'; flag: 'rangeOverflow'; limit: string }

export interface AmountValidityInput {
  reading: Reading
  decimals: number
  required: boolean
  min: string
  max: string
  hasCustomError: boolean
}

export function findProblem(input: AmountValidityInput): AmountProblem | null {
  const { reading, decimals, required, min, max, hasCustomError } = input
  if (hasCustomError) return { kind: 'custom', flag: 'customError' }
  if (reading.kind === 'empty') return required ? { kind: 'required', flag: 'valueMissing' } : null
  if (reading.kind === 'problem') {
    if (reading.problem !== 'too-large') return { kind: reading.problem, flag: 'badInput' }
    return { kind: 'above-max', flag: 'rangeOverflow', limit: max || largestExactAmount(decimals) }
  }

  const amount = Number(reading.amount)
  if (min && amount < Number(min)) return { kind: 'below-min', flag: 'rangeUnderflow', limit: min }
  if (max && amount > Number(max)) return { kind: 'above-max', flag: 'rangeOverflow', limit: max }
  return null
}
