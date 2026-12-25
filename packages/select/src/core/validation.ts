export type SelectValidityFlag = 'customError' | 'valueMissing' | 'badInput'

export interface SelectValidityInput {
  hasCustomError: boolean
  hasUnknownText: boolean
  hasValue: boolean
  required: boolean
}

export function findProblem(input: SelectValidityInput): SelectValidityFlag | null {
  if (input.hasCustomError) return 'customError'
  if (input.hasUnknownText) return 'badInput'
  return input.required && !input.hasValue ? 'valueMissing' : null
}
