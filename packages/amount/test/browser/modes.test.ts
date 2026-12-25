import { systemColor } from '@teselia/shared/test'
import { afterEach, describe, expect, it } from 'vitest'
import { commands } from 'vitest/browser'
import type { TesAmountElement } from '../../src/index'
import { controlOf, errorText, expectNoAxeViolations, inputOf, renderAmount, typeAndLeave } from '../support/amount'

const LONGEST_USUAL_AMOUNT = '999999999.99'
const addedStyles: HTMLStyleElement[] = []

function addPageStyles(css: string): void {
  const style = document.createElement('style')
  style.textContent = css
  document.head.append(style)
  addedStyles.push(style)
}

function shadowElement(el: TesAmountElement, selector: string): HTMLElement {
  return el.shadowRoot?.querySelector(selector) as HTMLElement
}

async function renderInContainer(attributes: string, styles: Partial<CSSStyleDeclaration>): Promise<TesAmountElement> {
  const el = await renderAmount(attributes)
  Object.assign((el.parentElement as HTMLElement).style, styles)
  return el
}

function expectNoClipping(element: HTMLElement): void {
  const name = element.id || element.className || element.tagName
  expect(element.scrollWidth, name).toBeLessThanOrEqual(element.clientWidth)
  expect(element.scrollHeight, name).toBeLessThanOrEqual(element.clientHeight)
}

afterEach(async () => {
  document.body.innerHTML = ''
  for (const style of addedStyles.splice(0)) style.remove()
  await commands.emulateMedia({ forcedColors: 'none' })
})

describe('forced colors (Windows High Contrast)', () => {
  it('keeps an error distinguishable by its thicker border', async (context) => {
    await commands.emulateMedia({ forcedColors: 'active' })
    if (!matchMedia('(forced-colors: active)').matches) context.skip()

    const el = await renderAmount()
    expect(getComputedStyle(controlOf(el)).borderTopWidth).toBe('1px')
    await typeAndLeave(el, 'abc')

    await expect.poll(() => getComputedStyle(controlOf(el)).borderTopWidth).toBe('3px')
  })

  it('keeps the focused field outlined', async (context) => {
    await commands.emulateMedia({ forcedColors: 'active' })
    if (!matchMedia('(forced-colors: active)').matches) context.skip()

    const el = await renderAmount()
    inputOf(el).focus()

    const { outlineStyle, outlineWidth, outlineColor, backgroundColor } = getComputedStyle(controlOf(el))
    expect([outlineStyle, outlineWidth]).toEqual(['solid', '2px'])
    expect(outlineColor).not.toBe(backgroundColor)
  })

  it('greys out a disabled amount with the system GrayText color', async (context) => {
    await commands.emulateMedia({ forcedColors: 'active' })
    if (!matchMedia('(forced-colors: active)').matches) context.skip()

    const el = await renderAmount('value="12" disabled')
    await expect.poll(() => inputOf(el).disabled).toBe(true)

    expect(getComputedStyle(controlOf(el)).borderTopColor).toBe(systemColor('GrayText'))
    for (const element of [inputOf(el), shadowElement(el, '.currency')]) {
      expect(getComputedStyle(element).color).toBe(systemColor('GrayText'))
    }
  })
})

describe('focus and disabled looks', () => {
  it('outlines the whole box while the field has focus', async () => {
    const el = await renderAmount()
    expect(getComputedStyle(controlOf(el)).outlineStyle).toBe('none')

    inputOf(el).focus()

    expect(getComputedStyle(controlOf(el)).outlineStyle).toBe('solid')
  })

  it('is muted when disabled, like the other components', async () => {
    const enabled = await renderAmount('value="12"')
    const disabled = await renderAmount('value="12" disabled')
    await expect.poll(() => inputOf(disabled).disabled).toBe(true)

    expect(getComputedStyle(inputOf(disabled)).color).not.toBe(getComputedStyle(inputOf(enabled)).color)
    expect(getComputedStyle(controlOf(disabled)).backgroundColor).not.toBe(
      getComputedStyle(controlOf(enabled)).backgroundColor,
    )
    expect(getComputedStyle(inputOf(disabled)).cursor).toBe('not-allowed')
  })
})

describe('right-to-left pages', () => {
  it('put the symbol on the left, and the amount next to the right edge, in left-to-right digits', async () => {
    const el = await renderAmount('lang="ar" value="1234.5"')
    ;(el.parentElement as HTMLElement).dir = 'rtl'
    const symbol = shadowElement(el, '.currency').getBoundingClientRect()

    expect(symbol.right).toBeLessThanOrEqual(inputOf(el).getBoundingClientRect().left)
    expect(getComputedStyle(inputOf(el)).direction).toBe('ltr')
    expect(getComputedStyle(inputOf(el)).textAlign).toBe('right')
    expect(inputOf(el).value).toBe('1,234.50')
  })
})

describe('reflow', () => {
  it('has room for a long amount with a long symbol', async () => {
    const el = await renderAmount(`lang="es" value="${LONGEST_USUAL_AMOUNT}"`)
    el.setAttribute('currency', 'USD')
    await expect.poll(() => shadowElement(el, '.currency').textContent).toBe('US$')

    expectNoClipping(inputOf(el))
  })

  it('stays inside a 288px container, also with large text', async () => {
    const el = await renderInContainer('value="1234.5"', { inlineSize: '288px', fontSize: '32px' })
    const container = (el.parentElement as HTMLElement).getBoundingClientRect()

    expect(controlOf(el).getBoundingClientRect().right).toBeLessThanOrEqual(container.right + 0.5)
    expectNoClipping(inputOf(el))
  })

  it('does not clip text with the WCAG text spacing override', async () => {
    addPageStyles(`
      * { line-height: 1.5 !important; letter-spacing: 0.12em !important; word-spacing: 0.16em !important; }
      p { margin-bottom: 2em !important; }
    `)
    const el = await renderInContainer('value="1234567.5" max="1000" hint="Without the electricity bill"', {
      inlineSize: '288px',
    })
    el.reportValidity()
    await expect.poll(() => errorText(el)).not.toBe('')

    for (const selector of ['input', '.control', '.hint', '.error']) expectNoClipping(shadowElement(el, selector))
  })

  it('has no axe violations in a narrow right-to-left page', async () => {
    const el = await renderInContainer('lang="ar" value="1234.5"', { inlineSize: '288px' })
    ;(el.parentElement as HTMLElement).dir = 'rtl'

    await expectNoAxeViolations(el)
  })
})
