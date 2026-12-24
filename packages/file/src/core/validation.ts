import { type NamedFile, isAccepted } from './accept'

export type FileProblem = 'empty' | 'type' | 'max-size'

export type FieldProblem = 'custom' | 'required' | 'max-files' | 'single-file' | 'several-files'

export type FileValidityFlag =
  | 'customError'
  | 'valueMissing'
  | 'tooLong'
  | 'badInput'
  | 'typeMismatch'
  | 'rangeOverflow'

export interface FileRules {
  accept: string | undefined
  maxSize: number | null
}

export interface FieldValidityInput {
  fileProblems: readonly (FileProblem | null)[]
  required: boolean
  maxFiles: number | null
  hasCustomError: boolean
}

export interface FieldValidity {
  problem: FieldProblem
  flag: FileValidityFlag
}

const FLAG_OF_FILE_PROBLEM = {
  empty: 'badInput',
  type: 'typeMismatch',
  'max-size': 'rangeOverflow',
} satisfies Record<FileProblem, FileValidityFlag>

export function findFileProblem(file: NamedFile & { readonly size: number }, rules: FileRules): FileProblem | null {
  if (file.size === 0) return 'empty'
  if (!isAccepted(file, rules.accept)) return 'type'
  if (rules.maxSize !== null && file.size > rules.maxSize) return 'max-size'
  return null
}

export function findFieldProblem(input: FieldValidityInput): FieldValidity | null {
  const { fileProblems, required, maxFiles, hasCustomError } = input
  if (hasCustomError) return { problem: 'custom', flag: 'customError' }
  if (required && fileProblems.length === 0) return { problem: 'required', flag: 'valueMissing' }
  if (maxFiles !== null && fileProblems.length > maxFiles) return { problem: 'max-files', flag: 'tooLong' }

  const firstProblem = fileProblems.find((problem) => problem !== null)
  if (!firstProblem) return null
  return {
    problem: fileProblems.length === 1 ? 'single-file' : 'several-files',
    flag: FLAG_OF_FILE_PROBLEM[firstProblem],
  }
}
