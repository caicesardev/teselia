import { afterEach, describe, expect, it, vi } from 'vitest'
import { userEvent } from 'vitest/browser'
import type { TesFileElement } from '../../src/index'
import {
  chooseButton,
  chooseFiles,
  errorText,
  expectNoAxeViolations,
  fileErrors,
  fileOf,
  noticeTexts,
  pickerOf,
  removeButtons,
  renderFile,
  renderInForm,
  shownNames,
  submittedNames,
} from '../support/file'

const cv = fileOf('cv.pdf', { type: 'application/pdf' })
const photo = fileOf('photo.png', { type: 'image/png' })
const big = fileOf('big.pdf', { size: 2_000, type: 'application/pdf' })
const empty = fileOf('empty.pdf', { size: 0, type: 'application/pdf' })

afterEach(() => {
  document.body.innerHTML = ''
  vi.restoreAllMocks()
})

describe('value', () => {
  it('submits one entry per file, and none without files', async () => {
    const { el, form } = await renderInForm('multiple')
    expect([...new FormData(form).keys()]).toEqual([])

    chooseFiles(el, cv, photo)
    expect(submittedNames(form)).toEqual(['cv.pdf', 'photo.png'])
    expect(new FormData(form).get('docs')).toBeInstanceOf(File)
  })

  it('follows the name, and submits nothing without one', async () => {
    const { el, form } = await renderInForm()
    chooseFiles(el, cv)

    el.name = 'other'
    expect([...new FormData(form).keys()]).toEqual(['other'])
    el.removeAttribute('name')
    expect([...new FormData(form).keys()]).toEqual([])
  })

  it('can be set from code, with an array, a FileList or nothing', async () => {
    const { el, form } = await renderInForm('multiple')
    const transfer = new DataTransfer()
    transfer.items.add(photo)

    el.files = [cv, cv]
    expect(submittedNames(form)).toEqual(['cv.pdf'])
    el.files = transfer.files
    await expect.poll(() => shownNames(el)).toEqual(['photo.png'])
    el.files = null
    expect(el.files).toEqual([])
  })

  it('gives a copy, so the page cannot change the list by accident', async () => {
    const el = await renderFile()
    chooseFiles(el, cv)

    el.files.pop()

    expect(el.files).toEqual([cv])
  })

  it('brings the files back when the browser restores the form', async () => {
    const { el } = await renderInForm('multiple')
    const saved = vi.spyOn(el.internals, 'setFormValue')
    chooseFiles(el, cv, photo)
    const state = saved.mock.lastCall?.[1] as FormData
    el.files = []

    el.formStateRestoreCallback(state, 'restore')

    expect(el.files.map((file) => file.name)).toEqual(['cv.pdf', 'photo.png'])
  })
})

describe('events', () => {
  function recordEvents(target: EventTarget) {
    const recorded: { type: string; custom: boolean; composed: boolean; names: string[] }[] = []
    for (const name of ['input', 'change', 'cancel']) {
      target.addEventListener(name, (event) => {
        const { files } = (event as CustomEvent<{ files: File[] }>).detail ?? { files: [] }
        const names = files.map((file) => file.name)
        recorded.push({ type: event.type, custom: event instanceof CustomEvent, composed: event.composed, names })
      })
    }
    return recorded
  }

  it('fires input and change once each when adding and removing', async () => {
    const el = await renderFile('multiple')
    const recorded = recordEvents(document)

    chooseFiles(el, cv, photo)
    await expect.poll(() => removeButtons(el).length).toBe(2)
    removeButtons(el)[0]?.click()

    const common = { custom: true, composed: true }
    expect(recorded).toEqual([
      { ...common, type: 'input', names: ['cv.pdf', 'photo.png'] },
      { ...common, type: 'change', names: ['cv.pdf', 'photo.png'] },
      { ...common, type: 'input', names: ['photo.png'] },
      { ...common, type: 'change', names: ['photo.png'] },
    ])
  })

  it('fires nothing when nothing changes, or when the change comes from code', async () => {
    const { el, form } = await renderInForm('multiple')
    chooseFiles(el, cv)
    const recorded = recordEvents(el)

    chooseFiles(el, cv)
    chooseFiles(el)
    pickerOf(el).dispatchEvent(new Event('cancel', { bubbles: true }))
    el.files = [photo]
    form.reset()

    expect(recorded).toEqual([])
  })

  it('lets a listener read the new form value and validity right away', async () => {
    const { el, form } = await renderInForm('required')
    const seen: unknown[] = []
    el.addEventListener('change', () => seen.push([submittedNames(form), el.checkValidity()]))

    chooseFiles(el, cv)

    expect(seen).toEqual([[['cv.pdf'], true]])
  })
})

describe('validation', () => {
  it('shows a missing file only when the form is submitted, and focuses the button', async () => {
    const { el, button, submissions } = await renderInForm('required')
    expect(el.validity.valueMissing).toBe(true)
    expect(errorText(el)).toBe('')

    await userEvent.click(button)

    await expect.poll(() => errorText(el)).toBe('Choose a file')
    expect(submissions).toEqual([])
    expect(el.shadowRoot?.activeElement).toBe(chooseButton(el))
  })

  it.each([
    ['empty', empty, 'badInput', 'This file is empty'],
    ['of another type', photo, 'typeMismatch', 'This type of file is not accepted'],
    ['too big', big, 'rangeOverflow', 'The file must be 1 kB or smaller'],
  ] as const)('shows at once that a file is %s, only once', async (_name, file, flag, message) => {
    const el = await renderFile('accept=".pdf" max-size="1000"')

    chooseFiles(el, file)

    await expect.poll(() => errorText(el)).toBe(message)
    expect(fileErrors(el)).toEqual([''])
    expect(el.validity[flag]).toBe(true)
    expect(el.validationMessage).toBe(message)
    expect(removeButtons(el)[0]?.getAttribute('aria-describedby')).toBe('error')
  })

  it('shows the error of each file next to it when there are several', async () => {
    const { el, button, submissions } = await renderInForm('multiple accept=".pdf" max-size="1000"')

    chooseFiles(el, cv, photo, big)

    await expect.poll(() => fileErrors(el)).toEqual([
      '',
      'This type of file is not accepted',
      'The file must be 1 kB or smaller',
    ])
    expect(errorText(el)).toBe('Remove the files with errors')
    const errorId = removeButtons(el)[1]?.getAttribute('aria-describedby') ?? ''
    expect(el.shadowRoot?.getElementById(errorId)?.textContent?.trim()).toBe('This type of file is not accepted')

    await userEvent.click(button)
    expect(submissions).toEqual([])
    expect(el.shadowRoot?.activeElement).toBe(removeButtons(el)[1])
    await expectNoAxeViolations(el)
  })

  it('can be submitted once the wrong file is removed', async () => {
    const { el, button, submissions } = await renderInForm('multiple accept=".pdf"')
    chooseFiles(el, cv, photo)
    await expect.poll(() => removeButtons(el).length).toBe(2)

    el.focus()
    expect(el.shadowRoot?.activeElement).toBe(removeButtons(el)[1])
    await userEvent.keyboard('{Enter}')
    await userEvent.click(button)

    expect(submissions).toEqual([['cv.pdf']])
    expect(errorText(el)).toBe('')
  })

  it('limits the number of files, only with multiple', async () => {
    const el = await renderFile('multiple max-files="2"')
    chooseFiles(el, cv, photo)
    expect(el.checkValidity()).toBe(true)

    chooseFiles(el, big)
    await expect.poll(() => errorText(el)).toBe('Choose no more than 2 files')
    expect(el.validity.tooLong).toBe(true)
  })

  it('accepts the limits as texts, like Vue templates give them', async () => {
    const el = await renderFile('multiple')
    Object.assign(el, { maxFiles: '1' })
    chooseFiles(el, cv, photo)
    await expect.poll(() => errorText(el)).toBe('Choose no more than 1 files')

    const other = await renderFile()
    Object.assign(other, { maxSize: '1' })
    chooseFiles(other, cv)
    expect(other.checkValidity()).toBe(false)
  })

  it('follows changes of the rules', async () => {
    const el = await renderFile()
    chooseFiles(el, photo)
    expect(el.checkValidity()).toBe(true)

    el.setAttribute('accept', '.pdf')

    await expect.poll(() => errorText(el)).toBe('This type of file is not accepted')
  })

  it('shows a server error at once, until the next change', async () => {
    const { el } = await renderInForm('multiple')
    chooseFiles(el, cv)

    el.setCustomValidity('The file contains a virus')
    await expect.poll(() => errorText(el)).toBe('The file contains a virus')
    expect(el.checkValidity()).toBe(false)

    chooseFiles(el, photo)
    await expect.poll(() => errorText(el)).toBe('')
    expect(el.checkValidity()).toBe(true)
  })

  it('warns in development about rules that cannot work', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})

    await renderFile('accept="pdf" max-size="5MB" max-files="3"')

    const warnings = warn.mock.calls.map(([text]) => String(text)).filter((text) => text.startsWith('[tes-file]'))
    expect(warnings).toEqual([
      expect.stringContaining('`accept` ignores "pdf"'),
      expect.stringContaining('`max-size`'),
      expect.stringContaining('`max-files`'),
    ])
  })
})

describe('form lifecycle', () => {
  it('empties everything on reset', async () => {
    const { el, form } = await renderInForm('multiple required')
    el.reportValidity()
    chooseFiles(el, cv)
    chooseFiles(el, cv)
    await expect.poll(() => noticeTexts(el)).toHaveLength(1)

    form.reset()

    expect(el.files).toEqual([])
    await expect.poll(() => noticeTexts(el)).toEqual([])
    expect(errorText(el)).toBe('')
  })

  it.each([
    ['disabled', (el: TesFileElement) => (el.disabled = true)],
    ['inside a disabled fieldset', (el: TesFileElement) => ((el.parentElement as HTMLFieldSetElement).disabled = true)],
  ])('cannot be used or submitted when it is %s', async (_name, disable) => {
    const el = await renderFile('name="docs"', 'fieldset')
    const form = document.createElement('form')
    document.body.append(form)
    form.append(el.parentElement as HTMLElement)
    chooseFiles(el, cv)
    await expect.poll(() => removeButtons(el).length).toBe(1)

    disable(el)

    await expect.poll(() => chooseButton(el).disabled && removeButtons(el)[0]?.disabled).toBe(true)
    expect(submittedNames(form)).toEqual([])
    await expectNoAxeViolations(el)
  })
})
