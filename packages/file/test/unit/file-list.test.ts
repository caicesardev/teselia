import { describe, expect, it } from 'vitest'
import { addFiles } from '../../src/core/file-list'

const file = (name: string, size = 10, lastModified = 1) => ({ name, size, lastModified })

describe('addFiles', () => {
  it('adds at the end and keeps the order', () => {
    const [a, b, c] = [file('a'), file('b'), file('c')]

    expect(addFiles([b], [c, a])).toEqual({ files: [b, c, a], added: [c, a], duplicates: [] })
  })

  it('leaves out files that are already there, or twice in the same selection', () => {
    const { files, added, duplicates } = addFiles([file('a')], [file('a'), file('b'), file('b')])

    expect(files).toEqual([file('a'), file('b')])
    expect(added).toEqual([file('b')])
    expect(duplicates).toEqual([file('a'), file('b')])
  })

  it('keeps files that only share the name', () => {
    const incoming = [file('scan.pdf', 11), file('scan.pdf', 10, 2)]

    expect(addFiles([file('scan.pdf')], incoming).files).toHaveLength(3)
  })

  it('does not change the current list', () => {
    const current = [file('a')]

    addFiles(current, [file('b')])

    expect(current).toEqual([file('a')])
  })
})
