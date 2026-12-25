export interface TextEdit {
  previous: string
  selectionBefore: readonly [start: number, end: number]
  text: string
  caret: number
  inputType: string
}

export interface EditedText {
  text: string
  caret: number
}

export function editWithoutGrouping(edit: TextEdit, groupSeparator: string): EditedText {
  const pieces = findPieces(edit)
  if (!pieces || !groupSeparator) return { text: edit.text, caret: edit.caret }

  const { before, inserted, removed, after } = pieces
  const start = ungroup(before, groupSeparator)
  const end = ungroup(after, groupSeparator)

  const onlyRemovedSeparators = removed !== '' && inserted === '' && ungroup(removed, groupSeparator) === ''
  if (!onlyRemovedSeparators) return { text: start + inserted + end, caret: start.length + inserted.length }
  if (edit.inputType.endsWith('Forward')) return { text: start + end.slice(1), caret: start.length }
  return { text: start.slice(0, -1) + end, caret: start.length - 1 }
}

function findPieces({ previous, selectionBefore: [start, end], text, caret, inputType }: TextEdit) {
  const isDeletion = inputType.startsWith('delete')
  const before = isDeletion ? text.slice(0, caret) : previous.slice(0, start)
  const after = isDeletion ? text.slice(caret) : previous.slice(end)
  const fits = (whole: string) =>
    whole.length >= before.length + after.length && whole.startsWith(before) && whole.endsWith(after)
  if (!fits(previous) || !fits(text)) return null

  return {
    before,
    after,
    inserted: text.slice(before.length, text.length - after.length),
    removed: previous.slice(before.length, previous.length - after.length),
  }
}

function ungroup(text: string, groupSeparator: string): string {
  return text.replaceAll(groupSeparator, '')
}
