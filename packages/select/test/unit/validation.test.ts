import { describe, expect, it } from 'vitest'
import { type SelectValidityInput, findProblem } from '../../src/core/validation'

const valid: SelectValidityInput = { hasCustomError: false, hasUnknownText: false, hasValue: true, required: true }

describe('findProblem', () => {
  it('has no problem with a chosen option, or empty when it is optional', () => {
    expect(findProblem(valid)).toBeNull()
    expect(findProblem({ ...valid, hasValue: false, required: false })).toBeNull()
  })

  it('asks for a value only when it is required', () => {
    expect(findProblem({ ...valid, hasValue: false })).toBe('valueMissing')
  })

  it('rejects unknown text even when the field is optional', () => {
    expect(findProblem({ ...valid, hasValue: false, hasUnknownText: true, required: false })).toBe('badInput')
    expect(findProblem({ ...valid, hasValue: false, hasUnknownText: true })).toBe('badInput')
  })

  it('shows the custom error first', () => {
    expect(findProblem({ hasCustomError: true, hasUnknownText: true, hasValue: false, required: true })).toBe('customError')
  })
})
