import { systemColor } from '@teselia/shared/test'
import { afterEach, describe, expect, it } from 'vitest'
import { commands, userEvent } from 'vitest/browser'
import type { TesSelectElement } from '../../src/index'
import {
  PROVINCES,
  errorText,
  expectNoAxeViolations,
  inputOf,
  isListOpen,
  optionNamed,
  popupOf,
  renderSelect,
  search,
  toggleOf,
} from '../support/select'

const LONG_NAME = 'Autonomous community with an extraordinarily long name that does not fit in one line'
const addedStyles: HTMLStyleElement[] = []

function addPageStyles(css: string): void {
  const style = document.createElement('style')
  style.textContent = css
  document.head.append(style)
  addedStyles.push(style)
}

async function openList(el: TesSelectElement): Promise<void> {
  inputOf(el).focus()
  inputOf(el).click()
  await expect.poll(() => isListOpen(el)).toBe(true)
}

function shadowElement(el: TesSelectElement, selector: string): HTMLElement {
  return el.shadowRoot?.querySelector(selector) as HTMLElement
}

function expectNoClipping(element: HTMLElement): void {
  const name = element.id || element.className || element.tagName
  expect(element.scrollWidth, name).toBeLessThanOrEqual(element.clientWidth)
  expect(element.scrollHeight, name).toBeLessThanOrEqual(element.clientHeight)
}

afterEach(async () => {
  document.body.innerHTML = ''
  document.documentElement.dir = ''
  for (const style of addedStyles.splice(0)) style.remove()
  await commands.emulateMedia({ forcedColors: 'none' })
})

describe('forced colors (Windows High Contrast)', () => {
  it('tells apart the chosen, the highlighted and the disabled options', async (context) => {
    await commands.emulateMedia({ forcedColors: 'active' })
    if (!matchMedia('(forced-colors: active)').matches) context.skip()

    const el = await renderSelect('value="ES"')
    await openList(el)
    await userEvent.keyboard('{ArrowUp}')

    expect(getComputedStyle(optionNamed(el, 'Spain')).backgroundColor).toBe(systemColor('SelectedItem'))
    await expect.poll(() => getComputedStyle(optionNamed(el, 'South Korea')).outlineStyle).toBe('solid')
    expect(getComputedStyle(optionNamed(el, 'Finland')).outlineStyle).toBe('none')
    expect(getComputedStyle(optionNamed(el, 'New Zealand')).color).toBe(systemColor('GrayText'))
  })

  it('shows an error with a thicker border and greys out a disabled field', async (context) => {
    await commands.emulateMedia({ forcedColors: 'active' })
    if (!matchMedia('(forced-colors: active)').matches) context.skip()

    const el = await renderSelect('required')
    el.reportValidity()
    await expect.poll(() => getComputedStyle(inputOf(el)).borderTopWidth).toBe('3px')

    const disabled = await renderSelect('disabled')
    await expect.poll(() => inputOf(disabled).disabled).toBe(true)
    expect(getComputedStyle(inputOf(disabled)).color).toBe(systemColor('GrayText'))
    expect(getComputedStyle(toggleOf(disabled)).color).toBe(systemColor('GrayText'))
  })
})

describe('right-to-left pages', () => {
  it('put the arrow on the left and align the list with the field', async () => {
    document.documentElement.dir = 'rtl'
    const el = await renderSelect('value="ES"')
    await openList(el)
    const field = inputOf(el).getBoundingClientRect()

    expect(toggleOf(el).getBoundingClientRect().left).toBeCloseTo(field.left, 0)
    expect(popupOf(el).getBoundingClientRect().right).toBeCloseTo(field.right, 0)
  })
})

describe('reflow', () => {
  it('takes the width of its container up to 20rem', async () => {
    const wide = await renderSelect()
    expect(wide.getBoundingClientRect().width).toBe(320)

    const narrow = await renderSelect()
    ;(narrow.parentElement as HTMLElement).style.inlineSize = '200px'
    expect(narrow.getBoundingClientRect().width).toBe(200)
  })

  it.each(['grid', 'flex', 'inline-grid'])('does not stretch a narrow %s container', async (display) => {
    const el = await renderSelect()
    Object.assign((el.parentElement as HTMLElement).style, { display, maxInlineSize: '200px' })

    expect(el.getBoundingClientRect().width).toBeLessThanOrEqual(200)
    expect(inputOf(el).getBoundingClientRect().width).toBeGreaterThan(100)
  })

  it('wraps long names inside the list, without going out of the page', async () => {
    const el = await renderSelect('', `<option>${LONG_NAME}</option><option>${'Unbreakable'.repeat(12)}</option>`)
    ;(el.parentElement as HTMLElement).style.fontSize = '24px'
    await openList(el)

    const popup = popupOf(el).getBoundingClientRect()
    expect(popup.left).toBeGreaterThanOrEqual(0)
    expect(popup.right).toBeLessThanOrEqual(document.documentElement.clientWidth)
    expectNoClipping(shadowElement(el, '[role="option"]'))
    expectNoClipping(shadowElement(el, '[role="option"]:last-of-type'))
  })

  it('does not clip text with the WCAG text spacing override', async () => {
    addPageStyles(`
      * { line-height: 1.5 !important; letter-spacing: 0.12em !important; word-spacing: 0.16em !important; }
      p { margin-bottom: 2em !important; }
    `)
    const el = await renderSelect('hint="The place where you live most of the year"')
    await search(el, 'fin')
    inputOf(el).blur()
    await expect.poll(() => errorText(el)).not.toBe('')

    for (const selector of ['input', '.hint', '.error']) expectNoClipping(shadowElement(el, selector))
  })

  it('has no axe violations with the list open in a narrow right-to-left page', async () => {
    document.documentElement.dir = 'rtl'
    const el = await renderSelect('value="SE"', PROVINCES)
    ;(el.parentElement as HTMLElement).style.inlineSize = '288px'
    await openList(el)

    await expectNoAxeViolations(el)
  })
})
