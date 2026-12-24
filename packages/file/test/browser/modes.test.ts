import { systemColor } from '@teselia/shared/test'
import { afterEach, describe, expect, it } from 'vitest'
import { commands, userEvent } from 'vitest/browser'
import type { TesFileElement } from '../../src/index'
import {
  chooseButton,
  chooseFiles,
  drag,
  dragged,
  expectNoAxeViolations,
  fileOf,
  removeButtons,
  renderFile,
  rowsOf,
  shadowElement,
} from '../support/file'

const LONG_NAME = `${'statement-of-account-'.repeat(6)}2026.pdf`
const LONG_NAME_WITHOUT_BREAKS = `${'a'.repeat(120)}.pdf`
const addedStyles: HTMLStyleElement[] = []

function addPageStyles(css: string): void {
  const style = document.createElement('style')
  style.textContent = css
  document.head.append(style)
  addedStyles.push(style)
}

async function renderWithFiles(attributes: string, styles: Partial<CSSStyleDeclaration> = {}): Promise<TesFileElement> {
  const el = await renderFile(`multiple hint="PDF only" ${attributes}`)
  Object.assign((el.parentElement as HTMLElement).style, styles)
  chooseFiles(el, fileOf(LONG_NAME), fileOf(LONG_NAME_WITHOUT_BREAKS), fileOf('empty.pdf', { size: 0 }))
  chooseFiles(el, fileOf(LONG_NAME))
  await expect.poll(() => rowsOf(el).length).toBe(3)
  return el
}

function expectEverythingInside(el: TesFileElement): void {
  const container = (el.parentElement as HTMLElement).getBoundingClientRect()
  for (const element of el.shadowRoot?.querySelectorAll<HTMLElement>('[part]') ?? []) {
    const { left, right, width } = element.getBoundingClientRect()
    if (width === 0) continue
    expect(left, element.className).toBeGreaterThanOrEqual(container.left - 0.5)
    expect(right, element.className).toBeLessThanOrEqual(container.right + 0.5)
    if (getComputedStyle(element).display === 'inline') continue
    expect(element.scrollWidth, element.className).toBeLessThanOrEqual(element.clientWidth + 1)
    expect(element.scrollHeight, element.className).toBeLessThanOrEqual(element.clientHeight + 1)
  }
}

afterEach(async () => {
  document.body.innerHTML = ''
  for (const style of addedStyles.splice(0)) style.remove()
  await commands.emulateMedia({ forcedColors: 'none' })
})

describe('forced colors (Windows High Contrast)', () => {
  it('tells wrong files and dragging apart by a thicker border', async (context) => {
    await commands.emulateMedia({ forcedColors: 'active' })
    if (!matchMedia('(forced-colors: active)').matches) context.skip()

    const el = await renderWithFiles('')
    const borders = rowsOf(el).map((row) => getComputedStyle(row).borderTopWidth)
    expect(borders).toEqual(['1px', '1px', '3px'])

    const area = shadowElement(el, '.area')
    expect(getComputedStyle(area).borderTopWidth).toBe('1px')
    drag(area, 'dragenter', dragged(fileOf('cv.pdf')))
    await expect.poll(() => getComputedStyle(area).borderTopWidth).toBe('3px')
    expect(getComputedStyle(area).borderTopColor).toBe(systemColor('Highlight'))
  })

  it('keeps the focused button outlined', async (context) => {
    await commands.emulateMedia({ forcedColors: 'active' })
    if (!matchMedia('(forced-colors: active)').matches) context.skip()

    const el = await renderFile()
    const previousField = document.createElement('input')
    el.before(previousField)
    previousField.focus()
    await userEvent.tab()

    await expect.poll(() => el.shadowRoot?.activeElement).toBe(chooseButton(el))
    const { outlineStyle, outlineWidth, outlineColor, backgroundColor } = getComputedStyle(chooseButton(el))
    expect([outlineStyle, outlineWidth]).toEqual(['solid', '2px'])
    expect(outlineColor).not.toBe(backgroundColor)
  })

  it('greys out the disabled buttons with the system GrayText color', async (context) => {
    await commands.emulateMedia({ forcedColors: 'active' })
    if (!matchMedia('(forced-colors: active)').matches) context.skip()

    const el = await renderWithFiles('')
    el.disabled = true
    await expect.poll(() => chooseButton(el).disabled).toBe(true)

    for (const button of [chooseButton(el), ...removeButtons(el)]) {
      expect(getComputedStyle(button).color).toBe(systemColor('GrayText'))
    }
  })
})

describe('disabled look', () => {
  it('is muted, like the other components', async () => {
    const enabled = await renderFile()
    const disabled = await renderFile('disabled')
    await expect.poll(() => chooseButton(disabled).disabled).toBe(true)

    const [normal, muted] = [enabled, disabled].map((el) => getComputedStyle(chooseButton(el)))
    expect(muted?.color).not.toBe(normal?.color)
    expect(muted?.backgroundColor).not.toBe(normal?.backgroundColor)
    expect(muted?.cursor).toBe('not-allowed')
  })
})

describe('right-to-left pages', () => {
  it('mirrors the rows, and keeps the direction of each name', async () => {
    const el = await renderFile('lang="ar"')
    ;(el.parentElement as HTMLElement).dir = 'rtl'
    chooseFiles(el, fileOf('cv (1).pdf'))
    await expect.poll(() => rowsOf(el).length).toBe(1)

    const name = shadowElement(el, '.file-name')
    const remove = removeButtons(el)[0] as HTMLButtonElement
    expect(remove.getBoundingClientRect().right).toBeLessThanOrEqual(name.getBoundingClientRect().left)
    expect(getComputedStyle(name).unicodeBidi).toBe('isolate')
    expect(getComputedStyle(name).direction).toBe('ltr')
  })
})

describe('reflow', () => {
  it('fits a 288px container, with long names wrapped', async () => {
    expectEverythingInside(await renderWithFiles('', { inlineSize: '288px' }))
  })

  it('fits with large text', async () => {
    expectEverythingInside(await renderWithFiles('', { inlineSize: '288px', fontSize: '32px' }))
  })

  it('does not clip text with the WCAG text spacing override', async () => {
    addPageStyles(`
      * { line-height: 1.5 !important; letter-spacing: 0.12em !important; word-spacing: 0.16em !important; }
      p { margin-bottom: 2em !important; }
    `)

    expectEverythingInside(await renderWithFiles('', { inlineSize: '288px' }))
  })

  it('has no axe violations in a narrow right-to-left page', async () => {
    await expectNoAxeViolations(await renderWithFiles('lang="ar"', { inlineSize: '288px', direction: 'rtl' }))
  })
})
