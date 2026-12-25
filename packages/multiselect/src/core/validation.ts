export type MultiselectValidityFlag = 'customError' | 'badInput' | 'tooLong' | 'valueMissing'

export interface MultiselectValidityInput {
  hasCustomError: boolean
  hasUnknownText: boolean
  chosenCount: number
  maxOptions: number | null
  required: boolean
}

export function findProblem(input: MultiselectValidityInput): MultiselectValidityFlag | null {
  if (input.hasCustomError) return 'customError'
  if (input.hasUnknownText) return 'badInput'
  if (input.maxOptions !== null && input.chosenCount > input.maxOptions) return 'tooLong'
  return input.required && input.chosenCount === 0 ? 'valueMissing' : null
}
