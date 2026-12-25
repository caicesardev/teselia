import { describe, expect, it } from 'vitest'
import { editWithoutGrouping } from '../../src/core/ungrouped-edit'

const PREVIOUS = '1.234.567,50'

function edit(marked: string, result: string, inputType: string, previous = PREVIOUS, groupSeparator = '.'): string {
  const start = marked.indexOf('|')
  const end = marked.lastIndexOf('|')
  const selectionBefore = [start, end === start ? start : end - 1] as const
  const caret = result.indexOf('|')
  const edited = editWithoutGrouping(
    { previous, selectionBefore, text: result.replace('|', ''), caret, inputType },
    groupSeparator,
  )
  return `${edited.text.slice(0, edited.caret)}|${edited.text.slice(edited.caret)}`
}

describe('editWithoutGrouping', () => {
  it.each([
    ['typing in the middle', '1.234|.567,50', '1.2349|.567,50', 'insertText', '12349|567,50'],
    ['typing at the end', '1.234.567,50|', '1.234.567,501|', 'insertText', '1234567,501|'],
    ['typing over a selection', '1.|234|.567,50', '1.8|.567,50', 'insertText', '18|567,50'],
    ['replacing everything', '|1.234.567,50|', '7|', 'insertText', '7|'],
    ['pasting over everything', '|1.234.567,50|', '1.5|', 'insertFromPaste', '1.5|'],
    ['pasting the same start over everything', '|1.234.567,50|', '1.234|', 'insertFromPaste', '1.234|'],
    ['typing a separator', '1.234|.567,50', '1.234,|.567,50', 'insertText', '1234,|567,50'],
    ['Backspace on a digit', '1.234|.567,50', '1.23|.567,50', 'deleteContentBackward', '123|567,50'],
    ['Backspace on a separator', '1.|234.567,50', '1|234.567,50', 'deleteContentBackward', '|234567,50'],
    ['Delete on a digit', '1.|234.567,50', '1.|34.567,50', 'deleteContentForward', '1|34567,50'],
    ['Delete on a separator', '1|.234.567,50', '1|234.567,50', 'deleteContentForward', '1|34567,50'],
    ['deleting a selection', '1.|234.|567,50', '1.|567,50', 'deleteContentBackward', '1|567,50'],
    ['deleting the decimals', '1.234.567|,50|', '1.234.567|', 'deleteContentBackward', '1234567|'],
    ['deleting everything', '|1.234.567,50|', '|', 'deleteByCut', '|'],
  ])('%s', (_name, before, after, inputType, expected) => {
    expect(edit(before, after, inputType)).toBe(expected)
  })

  it('also removes separators that are not points', () => {
    expect(edit('1 234|', '1 2345|', 'insertText', '1 234', ' ')).toBe('12345|')
  })

  it('leaves the text alone when the edit does not match the selection', () => {
    expect(edit('|1.234.567,50', '9.999|', 'insertReplacementText')).toBe('9.999|')
  })
})
