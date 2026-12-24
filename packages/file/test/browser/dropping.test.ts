import { afterEach, describe, expect, it } from 'vitest'
import {
  announcement,
  chooseButton,
  chooseFiles,
  drag,
  dragged,
  draggedFolder,
  draggedText,
  fileOf,
  noticeTexts,
  removeButtons,
  renderFile,
  shadowElement,
  shownNames,
} from '../support/file'

const cv = fileOf('cv.pdf')
const letter = fileOf('letter.pdf')

afterEach(() => {
  document.body.innerHTML = ''
})

describe('dropping files', () => {
  it('adds them, anywhere on the component', async () => {
    const el = await renderFile('multiple')

    expect(drag(shadowElement(el, '#label'), 'drop', dragged(cv, letter)).handled).toBe(true)

    await expect.poll(() => shownNames(el)).toEqual(['cv.pdf', 'letter.pdf'])
  })

  it('is :state(dragging) until the files leave the component or are dropped', async () => {
    const el = await renderFile()
    const area = shadowElement(el, '.area')
    const isDragging = () => el.matches(':state(dragging)')

    drag(shadowElement(el, '.field'), 'dragenter', dragged(cv))
    drag(chooseButton(el), 'dragenter', dragged(cv))
    drag(shadowElement(el, '.field'), 'dragleave', dragged(cv))
    await expect.poll(isDragging).toBe(true)
    expect(getComputedStyle(area).borderTopStyle).toBe('solid')

    drag(chooseButton(el), 'dragleave', dragged(cv))
    await expect.poll(isDragging).toBe(false)
    expect(getComputedStyle(area).borderTopStyle).toBe('dashed')

    drag(area, 'dragenter', dragged(cv))
    drag(area, 'drop', dragged(cv))
    await expect.poll(isDragging).toBe(false)
  })

  it('shows a copy cursor over the component', async () => {
    const el = await renderFile()

    expect(drag(chooseButton(el), 'dragover', dragged(cv))).toEqual({ handled: true, dropEffect: 'copy' })
  })

  it('ignores text and links', async () => {
    const el = await renderFile()
    const area = shadowElement(el, '.area')

    for (const type of ['dragenter', 'dragover', 'drop'] as const) {
      expect(drag(area, type, [draggedText]).handled).toBe(false)
    }
    expect(el.matches(':state(dragging)')).toBe(false)
  })

  it('accepts nothing while disabled, and does not let the browser open the file', async () => {
    const el = await renderFile('disabled')
    const area = shadowElement(el, '.area')

    drag(area, 'dragenter', dragged(cv))
    expect(drag(area, 'dragover', dragged(cv))).toEqual({ handled: true, dropEffect: 'none' })
    expect(drag(area, 'drop', dragged(cv)).handled).toBe(true)

    expect(el.files).toEqual([])
    expect(el.matches(':state(dragging)')).toBe(false)
  })
})

describe('notices', () => {
  it('adds nothing when several files are dropped on a field for one', async () => {
    const el = await renderFile()

    drag(shadowElement(el, '.area'), 'drop', dragged(cv, letter))

    await expect.poll(() => noticeTexts(el)).toEqual(['Only one file can be added'])
    expect(el.files).toEqual([])
    await expect.poll(() => announcement(el)).toBe('Only one file can be added')
  })

  it('leaves folders out, and adds the files dropped with them', async () => {
    const el = await renderFile('multiple')

    drag(shadowElement(el, '.area'), 'drop', [draggedFolder, ...dragged(cv)])

    await expect.poll(() => noticeTexts(el)).toEqual(['Folders cannot be added'])
    expect(el.files).toEqual([cv])
    await expect.poll(() => announcement(el)).toBe('Added: cv.pdf. Folders cannot be added')
  })

  it('counts only the files, not the folders, on a field for one', async () => {
    const el = await renderFile()

    drag(shadowElement(el, '.area'), 'drop', [draggedFolder, ...dragged(cv)])

    expect(el.files).toEqual([cv])
  })

  it('says when a file is already in the list', async () => {
    const el = await renderFile('multiple')
    chooseFiles(el, cv)

    chooseFiles(el, cv, letter)

    await expect.poll(() => noticeTexts(el)).toEqual(['Already in the list: cv.pdf'])
    expect(el.files.map((file) => file.name)).toEqual(['cv.pdf', 'letter.pdf'])
  })

  it('goes away with the next action', async () => {
    const el = await renderFile('multiple')
    chooseFiles(el, cv)
    chooseFiles(el, cv)
    await expect.poll(() => noticeTexts(el)).toHaveLength(1)

    removeButtons(el)[0]?.click()

    await expect.poll(() => noticeTexts(el)).toEqual([])
  })
})

describe('announcements', () => {
  it('reads up to three names, joined in the page language', async () => {
    const el = await renderFile('multiple lang="es" text-added="Añadidos: {files}"')

    chooseFiles(el, cv, letter, fileOf('foto.jpg'))

    await expect.poll(() => announcement(el)).toBe('Añadidos: cv.pdf, letter.pdf y foto.jpg')
  })

  it('reads the number of files when there are more', async () => {
    const el = await renderFile('multiple')

    chooseFiles(el, ...['a', 'b', 'c', 'd'].map((name) => fileOf(name)))

    await expect.poll(() => announcement(el)).toBe('Files added: 4')
  })

  it('reads the removed file, with special characters as they are', async () => {
    const el = await renderFile()
    chooseFiles(el, fileOf('$& cost.pdf'))
    await expect.poll(() => removeButtons(el).length).toBe(1)
    expect(removeButtons(el)[0]?.getAttribute('aria-label')).toBe('Remove $& cost.pdf')

    removeButtons(el)[0]?.click()

    await expect.poll(() => announcement(el)).toBe('Removed: $& cost.pdf')
  })
})
