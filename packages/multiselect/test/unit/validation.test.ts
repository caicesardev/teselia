import { describe, expect, it } from 'vitest'
import { type MultiselectValidityInput, findProblem } from '../../src/core/validation'

const valid: MultiselectValidityInput = {
  hasCustomError: false,
  hasUnknownText: false,
  chosenCount: 1,
  maxOptions: null,
  required: true,
}

describe('findProblem', () => {
  it('has no problem with at least one option, nor with none when it is optional', () => {
    expect(findProblem(valid)).toBeNull()
    expect(findProblem({ ...valid, chosenCount: 0, required: false })).toBeNull()
  })

  it('needs an option when it is required', () => {
    expect(findProblem({ ...valid, chosenCount: 0 })).toBe('valueMissing')
  })

  it('allows exactly the maximum, and no more', () => {
    expect(findProblem({ ...valid, chosenCount: 2, maxOptions: 2 })).toBeNull()
    expect(findProblem({ ...valid, chosenCount: 3, maxOptions: 2 })).toBe('tooLong')
  })

  it('reports one problem at a time, in order', () => {
    const everything = { hasCustomError: true, hasUnknownText: true, chosenCount: 3, maxOptions: 2, required: true }
    expect(findProblem(everything)).toBe('customError')
    expect(findProblem({ ...everything, hasCustomError: false })).toBe('badInput')
    expect(findProblem({ ...everything, hasCustomError: false, hasUnknownText: false })).toBe('tooLong')
  })
})
