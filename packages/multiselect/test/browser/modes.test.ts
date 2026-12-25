import { systemColor } from '@teselia/shared/test'
import { afterEach, describe, expect, it } from 'vitest'
import { commands, userEvent } from 'vitest/browser'
import type { TesMultiselectElement } from '../../src/index'
import {
  chosenButtons,
  errorText,
  expectNoAxeViolations,
  inputOf,
  openList,
  optionNamed,
  popupOf,
  renderMultiselect,
  search,
  toggleOf,
} from '../support/multiselect'

const LONG_NAME = 'Autonomous community with an extraordinarily long name that does not fit in one line'
const addedStyles: HTMLStyleElement[] = []

function addPageStyles(css: string): void {
  const style = document.createElement('style')
  style.textContent = css
  document.head.append(style)
  addedStyles.push(style)
}

function shadowElement(el: TesMultiselectElement, selector: string): HTMLElement {
  return el.shadowRoot?.querySelector(selector) as HTMLElement
}

function expectNoClipping(element: HTMLElement): void {
  const name = element.id || element.className || element.tagName
  expect(element.scrollWidth, name).toBeLessThanOrEqual(element.clientWidth)
  expect(element.scrollHeight, name).toBeLessThanOrEqual(element.clientHeight)
}

function checkboxOf(el: TesMultiselectElement, name: string): HTMLElement {
  return optionNamed(el, name).querySelector('.checkbox') as HTMLElement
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

    const el = await renderMultiselect()
    el.value = ['ES', 'FI']
    await openList(el)
    await userEvent.keyboard('{ArrowDown}')

    expect(getComputedStyle(checkboxOf(el, 'Spain')).backgroundColor).toBe(systemColor('SelectedItem'))
    expect(getComputedStyle(checkboxOf(el, 'Spain')).color).toBe(systemColor('SelectedItemText'))
    expect(getComputedStyle(optionNamed(el, 'Spain')).color).toBe(systemColor('CanvasText'))
    await expect.poll(() => getComputedStyle(optionNamed(el, 'Finland')).outlineStyle).toBe('solid')
    expect(getComputedStyle(optionNamed(el, 'Finland')).outlineColor).toBe(systemColor('Highlight'))
    expect(getComputedStyle(optionNamed(el, 'Spain')).outlineStyle).toBe('none')
    expect(getComputedStyle(optionNamed(el, 'New Zealand')).color).toBe(systemColor('GrayText'))
  })

  it('shows an error with a thicker border and greys out what is disabled', async (context) => {
    await commands.emulateMedia({ forcedColors: 'active' })
    if (!matchMedia('(forced-colors: active)').matches) context.skip()

    const el = await renderMultiselect('required')
    el.reportValidity()
    await expect.poll(() => getComputedStyle(inputOf(el)).borderTopWidth).toBe('3px')

    const disabled = await renderMultiselect('disabled')
    disabled.value = ['ES']
    await expect.poll(() => chosenButtons(disabled)).toHaveLength(1)
    for (const element of [inputOf(disabled), toggleOf(disabled), chosenButtons(disabled)[0] as HTMLElement]) {
      expect(getComputedStyle(element).color).toBe(systemColor('GrayText'))
    }
  })
})

describe('right-to-left pages', () => {
  it('put the arrow on the left, and the checkboxes and the first chosen option on the right', async () => {
    document.documentElement.dir = 'rtl'
    const el = await renderMultiselect()
    el.value = ['ES', 'FI']
    await openList(el)
    const field = inputOf(el).getBoundingClientRect()
    const option = optionNamed(el, 'Spain').getBoundingClientRect()

    expect(toggleOf(el).getBoundingClientRect().left).toBeCloseTo(field.left, 0)
    expect(checkboxOf(el, 'Spain').getBoundingClientRect().left).toBeGreaterThan(option.left + option.width / 2)
    expect(chosenButtons(el)[0]?.getBoundingClientRect().right).toBeCloseTo(field.right, 0)
  })
})

describe('reflow', () => {
  it('takes the width of its container up to 20rem, also with many chosen options', async () => {
    const el = await renderMultiselect()
    el.value = ['AX', 'FI', 'NL', 'KP', 'KR', 'ES']
    await expect.poll(() => chosenButtons(el)).toHaveLength(6)

    expect(el.getBoundingClientRect().width).toBe(320)
  })

  it.each(['block', 'grid', 'flex', 'inline-grid'])('does not stretch a narrow %s container', async (display) => {
    const el = await renderMultiselect('', `<option selected>${LONG_NAME}</option><option selected>Two</option>`)
    Object.assign((el.parentElement as HTMLElement).style, { display, maxInlineSize: '200px' })

    expect(el.getBoundingClientRect().width).toBeLessThanOrEqual(200)
    expect(inputOf(el).getBoundingClientRect().width).toBeGreaterThan(100)
    for (const button of chosenButtons(el)) expect(button.getBoundingClientRect().width).toBeLessThanOrEqual(200)
  })

  it('wraps long names in the list and in the chosen options', async () => {
    const unbreakable = 'Unbreakable'.repeat(12)
    const el = await renderMultiselect('', `<option selected>${LONG_NAME}</option><option selected>${unbreakable}</option>`)
    ;(el.parentElement as HTMLElement).style.fontSize = '24px'
    await openList(el)

    const popup = popupOf(el).getBoundingClientRect()
    expect(popup.left).toBeGreaterThanOrEqual(0)
    expect(popup.right).toBeLessThanOrEqual(document.documentElement.clientWidth)
    expectNoClipping(optionNamed(el, LONG_NAME))
    expectNoClipping(optionNamed(el, unbreakable))
    for (const button of chosenButtons(el)) expectNoClipping(button)
  })

  it('does not clip text with the WCAG text spacing override', async () => {
    addPageStyles(`
      * { line-height: 1.5 !important; letter-spacing: 0.12em !important; word-spacing: 0.16em !important; }
      p { margin-bottom: 2em !important; }
    `)
    const el = await renderMultiselect('hint="The places where you have lived for more than a year"')
    el.value = ['AX']
    await search(el, 'fin')
    inputOf(el).blur()
    await expect.poll(() => errorText(el)).not.toBe('')

    for (const selector of ['input', '.hint', '.error', '.chosen-count', '.chosen-option']) {
      expectNoClipping(shadowElement(el, selector))
    }
  })

  it('has no axe violations with the list open in a narrow right-to-left page', async () => {
    document.documentElement.dir = 'rtl'
    const el = await renderMultiselect()
    el.value = ['ES', 'FI']
    ;(el.parentElement as HTMLElement).style.inlineSize = '288px'
    await openList(el)

    await expectNoAxeViolations(el)
  })
})
