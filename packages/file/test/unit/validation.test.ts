import { describe, expect, it } from 'vitest'
import { type FieldValidityInput, findFieldProblem, findFileProblem } from '../../src/core/validation'

const rules = { accept: '.pdf', maxSize: 100 }

describe('findFileProblem', () => {
  it('accepts a file within the limits, both included', () => {
    expect(findFileProblem({ name: 'a.pdf', type: '', size: 100 }, rules)).toBeNull()
    expect(findFileProblem({ name: 'a.xyz', type: '', size: 1e12 }, { accept: undefined, maxSize: null })).toBeNull()
  })

  it('reports an empty file, then the type, then the size', () => {
    expect(findFileProblem({ name: 'a.png', type: 'image/png', size: 0 }, rules)).toBe('empty')
    expect(findFileProblem({ name: 'a.png', type: 'image/png', size: 101 }, rules)).toBe('type')
    expect(findFileProblem({ name: 'a.pdf', type: 'application/pdf', size: 101 }, rules)).toBe('max-size')
  })
})

describe('findFieldProblem', () => {
  const find = (input: Partial<FieldValidityInput>) =>
    findFieldProblem({ fileProblems: [], required: false, maxFiles: null, hasCustomError: false, ...input })

  it('accepts no files when not required, and good files', () => {
    expect(find({})).toBeNull()
    expect(find({ required: true, maxFiles: 2, fileProblems: [null, null] })).toBeNull()
  })

  it('reports a missing file', () => {
    expect(find({ required: true })).toEqual({ problem: 'required', flag: 'valueMissing' })
  })

  it('reports too many files before the errors of the files', () => {
    expect(find({ maxFiles: 1, fileProblems: ['empty', null] })).toEqual({ problem: 'max-files', flag: 'tooLong' })
  })

  it('tells one wrong file alone from a wrong file among others', () => {
    expect(find({ fileProblems: ['type'] })).toEqual({ problem: 'single-file', flag: 'typeMismatch' })
    expect(find({ fileProblems: [null, 'max-size', 'empty'] })).toEqual({ problem: 'several-files', flag: 'rangeOverflow' })
    expect(find({ fileProblems: ['empty', null] })).toEqual({ problem: 'several-files', flag: 'badInput' })
  })

  it('puts a custom error before the rest', () => {
    expect(find({ required: true, hasCustomError: true })).toEqual({ problem: 'custom', flag: 'customError' })
  })
})
