import { afterEach, describe, expect, it, vi } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import { TesFileElement, define } from '../../src/index'
import {
  chooseButton,
  chooseFiles,
  expectNoAxeViolations,
  fileOf,
  pickerOf,
  removeButtons,
  renderFile,
  rowsOf,
  shownNames,
} from '../support/file'

afterEach(() => {
  document.body.innerHTML = ''
  vi.restoreAllMocks()
})

describe('<tes-file> registration', () => {
  it('auto-registers as a form-associated custom element', () => {
    expect(customElements.get('tes-file')).toBe(TesFileElement)
    expect(TesFileElement.formAssociated).toBe(true)
  })

  it('can be registered under a custom tag name too', () => {
    define('my-file')

    expect(customElements.get('my-file')?.prototype).toBeInstanceOf(TesFileElement)
  })
})

describe('choosing files', () => {
  it('opens the native picker from the button, once, and with the keyboard too', async () => {
    const openPicker = vi.spyOn(HTMLInputElement.prototype, 'click').mockImplementation(() => {})
    const el = await renderFile('accept=".pdf" multiple')

    await userEvent.click(chooseButton(el))
    expect(openPicker).toHaveBeenCalledTimes(1)

    chooseButton(el).focus()
    await userEvent.keyboard('{Enter}')
    expect(openPicker).toHaveBeenCalledTimes(2)
    expect(openPicker.mock.contexts[0]).toBe(pickerOf(el))
    expect([pickerOf(el).accept, pickerOf(el).multiple]).toEqual(['.pdf', true])
  })

  it('lets the page see one click, not two', async () => {
    const el = await renderFile()
    const clicks = vi.fn()
    el.addEventListener('click', clicks)

    pickerOf(el).dispatchEvent(new MouseEvent('click', { bubbles: true, composed: true, cancelable: true }))

    expect(clicks).not.toHaveBeenCalled()
  })

  it('works with a real selection', async () => {
    const el = await renderFile('multiple')

    await userEvent.upload(pickerOf(el), [fileOf('cv.pdf'), fileOf('letter.pdf')])

    expect(el.files.map((file) => file.name)).toEqual(['cv.pdf', 'letter.pdf'])
  })

  it('adds with multiple, in the order of selection', async () => {
    const el = await renderFile('multiple')

    chooseFiles(el, fileOf('b.pdf'), fileOf('a.pdf'))
    chooseFiles(el, fileOf('c.pdf'))

    await expect.poll(() => shownNames(el)).toEqual(['b.pdf', 'a.pdf', 'c.pdf'])
  })

  it('replaces the file without multiple', async () => {
    const el = await renderFile()

    chooseFiles(el, fileOf('old.pdf'))
    chooseFiles(el, fileOf('new.pdf'))

    await expect.poll(() => shownNames(el)).toEqual(['new.pdf'])
  })

  it.each([
    ['', 'Choose file', 'Replace file'],
    ['multiple', 'Choose files', 'Add more files'],
  ])('says in the button what choosing will do (%o)', async (attributes, before, after) => {
    const el = await renderFile(attributes)
    expect(chooseButton(el).textContent?.trim()).toBe(before)

    chooseFiles(el, fileOf('cv.pdf'))

    await expect.poll(() => chooseButton(el).textContent?.trim()).toBe(after)
  })

  it('empties the picker, so a removed file can be chosen again', async () => {
    const el = await renderFile()
    chooseFiles(el, fileOf('cv.pdf'))
    expect(pickerOf(el).value).toBe('')
  })

  it('keeps the list when the picker is closed without choosing', async () => {
    const el = await renderFile('multiple')
    chooseFiles(el, fileOf('cv.pdf'))

    chooseFiles(el)

    expect(el.files).toHaveLength(1)
  })

  it('shows the size in the page language', async () => {
    const el = await renderFile('lang="es"')

    chooseFiles(el, fileOf('cv.pdf', { size: 1_500 }))

    await expect.poll(() => rowsOf(el)[0]?.querySelector('.file-size')?.textContent).toBe('1,5 kB')
  })
})

describe('removing files', () => {
  async function renderWith(...names: string[]): Promise<TesFileElement> {
    const el = await renderFile('multiple')
    chooseFiles(el, ...names.map((name) => fileOf(name)))
    await expect.poll(() => shownNames(el)).toEqual(names)
    return el
  }

  const focusedName = (el: TesFileElement) => el.shadowRoot?.activeElement?.getAttribute('aria-label')

  it('removes only that file', async () => {
    const el = await renderWith('a', 'b', 'c')

    await userEvent.click(removeButtons(el)[1] as HTMLButtonElement)

    expect(el.files.map((file) => file.name)).toEqual(['a', 'c'])
  })

  it('moves focus to the next file, then to the previous one, then to the main button', async () => {
    const el = await renderWith('a', 'b', 'c')
    removeButtons(el)[1]?.focus()

    await userEvent.keyboard('{Enter}')
    await expect.poll(() => focusedName(el)).toBe('Remove c')

    await userEvent.keyboard('{Enter}')
    await expect.poll(() => focusedName(el)).toBe('Remove a')

    await userEvent.keyboard('{Enter}')
    await expect.poll(() => el.shadowRoot?.activeElement).toBe(chooseButton(el))
  })

  it('creates a new button for the next file, so screen readers announce the change', async () => {
    const el = await renderWith('a', 'b')
    const [removeA, removeB] = removeButtons(el)

    await userEvent.click(removeA as HTMLButtonElement)

    await expect.poll(() => removeButtons(el)).toEqual([removeB])
  })
})

describe('<tes-file> accessibility', () => {
  it('names the group with the label, and the buttons starting with their visible text', async () => {
    const el = await renderFile('multiple')
    chooseFiles(el, fileOf('cv.pdf'))
    const group = page.getByRole('group', { name: 'Attachments' })

    await expect.element(group.getByRole('button', { name: 'Add more files Attachments' })).toBeVisible()
    await expect.element(group.getByRole('button', { name: 'Remove cv.pdf' })).toBeVisible()
    await expect.element(group.getByRole('listitem')).toBeVisible()
  })

  it('describes the button with required, the hint and the error', async () => {
    const el = await renderFile('required hint="PDF only"')
    await expect.element(page.getByRole('button')).toHaveAccessibleDescription('Required PDF only')

    el.reportValidity()

    await expect.element(page.getByRole('button')).toHaveAccessibleDescription('Required PDF only Choose a file')
  })

  it('has no axe violations, empty or with files', async () => {
    const el = await renderFile('multiple required hint="PDF only"')
    await expectNoAxeViolations(el)

    chooseFiles(el, fileOf('cv.pdf'), fileOf('empty.pdf', { size: 0 }))
    await expect.poll(() => rowsOf(el).length).toBe(2)
    await expectNoAxeViolations(el)
  })
})
