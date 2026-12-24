import { systemColor } from '@teselia/shared/test'
import { afterEach, describe, expect, it } from 'vitest'
import { commands, userEvent } from 'vitest/browser'
import type { TesDateElement } from '../../src/index'
import { errorText, expectNoAxeViolations, fieldOf, fieldsOf, focusedField, markedFields, renderDate, renderInForm, typeDate } from '../support/date'

const addedStyles: HTMLStyleElement[] = []

function addPageStyles(css: string): void {
  const style = document.createElement('style')
  style.textContent = css
  document.head.append(style)
  addedStyles.push(style)
}

function shadowElement(el: TesDateElement, selector: string): HTMLElement {
  return el.shadowRoot?.querySelector(selector) as HTMLElement
}

async function renderInContainer(attributes: string, styles: Partial<CSSStyleDeclaration>): Promise<TesDateElement> {
  const el = await renderDate(attributes)
  Object.assign((el.parentElement as HTMLElement).style, styles)
  return el
}

function lineOf(field: HTMLElement): number {
  return Math.round(field.getBoundingClientRect().top)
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
  it('keeps the failing field distinguishable by its thicker border', async (context) => {
    await commands.emulateMedia({ forcedColors: 'active' })
    if (!matchMedia('(forced-colors: active)').matches) context.skip()

    const { el, button } = await renderInForm()
    await typeDate(el, { day: '25', month: '13', year: '1990' })
    button.focus()
    await expect.poll(() => markedFields(el)).toEqual(['month'])

    expect(getComputedStyle(fieldOf(el, 'month')).borderTopWidth).toBe('3px')
    expect(getComputedStyle(fieldOf(el, 'day')).borderTopWidth).toBe('1px')
  })

  it('keeps the focused field outlined', async (context) => {
    await commands.emulateMedia({ forcedColors: 'active' })
    if (!matchMedia('(forced-colors: active)').matches) context.skip()

    const el = await renderDate()
    fieldOf(el, 'day').focus()

    const { outlineStyle, outlineWidth, outlineColor, backgroundColor } = getComputedStyle(fieldOf(el, 'day'))
    expect([outlineStyle, outlineWidth]).toEqual(['solid', '2px'])
    expect(outlineColor).not.toBe(backgroundColor)
  })

  it('greys out a disabled date with the system GrayText color', async (context) => {
    await commands.emulateMedia({ forcedColors: 'active' })
    if (!matchMedia('(forced-colors: active)').matches) context.skip()

    const el = await renderDate('value="1990-12-25" disabled')
    await expect.poll(() => fieldOf(el, 'day').disabled).toBe(true)

    for (const field of fieldsOf(el)) {
      expect(getComputedStyle(field).color).toBe(systemColor('GrayText'))
      expect(getComputedStyle(field).borderTopColor).toBe(systemColor('GrayText'))
    }
  })
})

describe('disabled look', () => {
  it('is muted, like the other components', async () => {
    const enabled = await renderDate('value="1990-12-25"')
    const disabled = await renderDate('value="1990-12-25" disabled')
    await expect.poll(() => fieldOf(disabled, 'day').disabled).toBe(true)

    const [normal, muted] = [enabled, disabled].map((el) => getComputedStyle(fieldOf(el, 'day')))
    expect(muted?.color).not.toBe(normal?.color)
    expect(muted?.backgroundColor).not.toBe(normal?.backgroundColor)
    expect(muted?.cursor).toBe('not-allowed')
  })
})

describe('right-to-left pages', () => {
  it('puts the first field of the language on the right, and Tab follows it', async () => {
    const el = await renderDate('lang="ar"')
    ;(el.parentElement as HTMLElement).dir = 'rtl'
    const [day, month, year] = fieldsOf(el).map((field) => field.getBoundingClientRect())

    expect(fieldsOf(el).map((field) => field.id)).toEqual(['day', 'month', 'year'])
    expect(day?.left).toBeGreaterThan(month?.left ?? Infinity)
    expect(month?.left).toBeGreaterThan(year?.left ?? Infinity)

    fieldOf(el, 'day').focus()
    await userEvent.tab()
    expect(focusedField(el)).toBe('month')
  })
})

describe('reflow', () => {
  it('fits the three fields on one line in a 288px container', async () => {
    const el = await renderInContainer('', { inlineSize: '288px' })

    expect(new Set(fieldsOf(el).map(lineOf)).size).toBe(1)
    expect(el.getBoundingClientRect().width).toBeLessThanOrEqual(288)
  })

  it('wraps with large text, without going out of the container', async () => {
    const el = await renderInContainer('value="1990-12-25"', { inlineSize: '288px', fontSize: '64px' })
    const right = (el.parentElement as HTMLElement).getBoundingClientRect().right

    expect(new Set(fieldsOf(el).map(lineOf)).size).toBeGreaterThan(1)
    for (const field of fieldsOf(el)) {
      expect(field.getBoundingClientRect().right).toBeLessThanOrEqual(right + 0.5)
      expectNoClipping(field)
    }
  })

  it('does not clip text with the WCAG text spacing override', async () => {
    addPageStyles(`
      * { line-height: 1.5 !important; letter-spacing: 0.12em !important; word-spacing: 0.16em !important; }
      p { margin-bottom: 2em !important; }
    `)
    const el = await renderInContainer('value="2000-12-28" max="1999-12-31" hint="As it appears in your passport"', {
      inlineSize: '288px',
    })
    el.reportValidity()
    await expect.poll(() => errorText(el)).not.toBe('')

    for (const field of fieldsOf(el)) expectNoClipping(field)
    for (const selector of ['.group', '.hint', '.error']) expectNoClipping(shadowElement(el, selector))
  })

  it('has no axe violations in a narrow right-to-left page', async () => {
    const el = await renderInContainer('lang="ar" value="1990-12-25"', { inlineSize: '288px', direction: 'rtl' })

    await expectNoAxeViolations(el)
  })
})
