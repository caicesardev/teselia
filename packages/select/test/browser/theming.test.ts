import { REQUIRED_TOKEN_CONTRASTS, contrastRatio, resolveColor } from '@teselia/shared/test'
import { afterEach, describe, expect, it } from 'vitest'
import type { TesSelectElement } from '../../src/index'
import {
  PROVINCES,
  inputOf,
  isListOpen,
  leave,
  optionElements,
  optionNamed,
  popupOf,
  renderSelect,
  search,
} from '../support/select'

async function renderInScheme(colorScheme: 'light' | 'dark'): Promise<TesSelectElement> {
  const el = await renderSelect('value="ES"')
  ;(el.parentElement as HTMLElement).style.colorScheme = colorScheme
  return el
}

async function openList(el: TesSelectElement): Promise<void> {
  inputOf(el).focus()
  inputOf(el).click()
  await expect.poll(() => isListOpen(el)).toBe(true)
}

const colorOf = (el: TesSelectElement, element: HTMLElement, property: 'color' | 'backgroundColor') =>
  resolveColor(el, getComputedStyle(element)[property])

afterEach(() => {
  document.body.innerHTML = ''
  document.documentElement.style.removeProperty('--tes-color-border')
})

describe.each(['light', 'dark'] as const)('default design tokens in %s color scheme', (scheme) => {
  it.each(REQUIRED_TOKEN_CONTRASTS)('%s on %s meets %s:1', async (foreground, background, minimum) => {
    const el = await renderInScheme(scheme)

    expect(contrastRatio(el, `var(${foreground})`, `var(${background})`)).toBeGreaterThanOrEqual(minimum)
  })

  it('paints the field, the list and the chosen option with the scheme palette', async () => {
    const el = await renderInScheme(scheme)
    await openList(el)
    const chosen = optionNamed(el, 'Spain')

    expect(colorOf(el, inputOf(el), 'backgroundColor')).toEqual(resolveColor(el, 'var(--_bg)'))
    expect(colorOf(el, popupOf(el), 'backgroundColor')).toEqual(resolveColor(el, 'var(--_bg)'))
    expect(colorOf(el, chosen, 'backgroundColor')).toEqual(resolveColor(el, 'var(--_accent)'))
    expect(colorOf(el, chosen, 'color')).toEqual(resolveColor(el, 'var(--_on-accent)'))
  })
})

describe('design tokens', () => {
  it('lets consumers override the shared tokens from any ancestor, including :root', async () => {
    document.documentElement.style.setProperty('--tes-color-border', 'rgb(255, 0, 0)')
    const el = await renderSelect()

    expect(getComputedStyle(inputOf(el)).borderTopColor).toBe('rgb(255, 0, 0)')
  })

  it('applies the radius, the font and the height of the list', async () => {
    const el = await renderSelect()
    el.style.setProperty('--tes-radius', '12px')
    el.style.setProperty('--tes-font-family', 'monospace')
    el.style.setProperty('--tes-popup-max-height', '100px')
    await openList(el)

    expect(getComputedStyle(inputOf(el)).borderTopLeftRadius).toBe('12px')
    expect(getComputedStyle(inputOf(el)).fontFamily).toContain('monospace')
    expect(el.shadowRoot?.querySelector('[role="listbox"]')?.clientHeight).toBe(100)
  })
})

describe('parts', () => {
  it.each(['field', 'label', 'input', 'popup', 'listbox', 'hint', 'error'])('exposes %s once', async (name) => {
    const el = await renderSelect('hint="Where you live"')

    expect(el.shadowRoot?.querySelectorAll(`[part="${name}"]`)).toHaveLength(1)
  })

  it('expose the options, the chosen one and the titles of the groups', async () => {
    const el = await renderSelect('value="SE"', PROVINCES)
    await openList(el)

    expect(el.shadowRoot?.querySelectorAll('[part~="option"]')).toHaveLength(4)
    expect(el.shadowRoot?.querySelectorAll('[part~="option-selected"]')).toHaveLength(1)
    expect(el.shadowRoot?.querySelectorAll('[part="group-label"]')).toHaveLength(2)
  })

  it('expose the message without results', async () => {
    const el = await renderSelect()
    await search(el, 'zzz')

    await expect.poll(() => el.shadowRoot?.querySelectorAll('[part="no-results"]').length).toBe(1)
  })
})

describe('custom states', () => {
  it('is :state(open) while the list is open', async () => {
    const el = await renderSelect()
    expect(el.matches(':state(open)')).toBe(false)
    await openList(el)
    await expect.poll(() => el.matches(':state(open)')).toBe(true)
  })

  it('is :state(empty) until there is any text', async () => {
    const el = await renderSelect()
    expect(el.matches(':state(empty)')).toBe(true)

    await search(el, 'f')
    await expect.poll(() => el.matches(':state(empty)')).toBe(false)
  })

  it('is :state(invalid) only while an error is shown', async () => {
    const el = await renderSelect()
    await search(el, 'fin')
    expect(el.matches(':state(invalid)')).toBe(false)
    await leave(el)
    await expect.poll(() => el.matches(':state(invalid)')).toBe(true)

    el.value = 'FI'
    await expect.poll(() => el.matches(':state(invalid)')).toBe(false)
  })
})

describe('groups', () => {
  it('have a line between them, but not after the last one', async () => {
    const el = await renderSelect('', PROVINCES)
    await openList(el)
    const lines = Array.from(el.shadowRoot?.querySelectorAll('[role="group"]') ?? [], (group) =>
      getComputedStyle(group).borderBlockEndWidth,
    )

    expect(lines).toEqual(['1px', '0px'])
  })
})

describe('options', () => {
  it('are at least 44px high', async () => {
    const el = await renderSelect()
    await openList(el)

    for (const option of optionElements(el)) expect(option.getBoundingClientRect().height).toBeGreaterThanOrEqual(44)
  })
})
