import { REQUIRED_TOKEN_CONTRASTS, contrastRatio, resolveColor } from '@teselia/shared/test'
import { afterEach, describe, expect, it } from 'vitest'
import type { TesMultiselectElement } from '../../src/index'
import {
  PROVINCES,
  chosenButtons,
  inputOf,
  leave,
  openList,
  optionElements,
  optionNamed,
  popupOf,
  renderMultiselect,
  search,
} from '../support/multiselect'

async function renderInScheme(colorScheme: 'light' | 'dark'): Promise<TesMultiselectElement> {
  const el = await renderMultiselect()
  el.value = ['ES', 'FI']
  ;(el.parentElement as HTMLElement).style.colorScheme = colorScheme
  return el
}

const colorOf = (el: TesMultiselectElement, element: HTMLElement, property: 'color' | 'backgroundColor') =>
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

  it('paints the field, the list, the checkboxes and the chosen options with the scheme palette', async () => {
    const el = await renderInScheme(scheme)
    await openList(el)
    const chosen = optionNamed(el, 'Spain')
    const checkbox = chosen.querySelector('.checkbox') as HTMLElement

    expect(colorOf(el, inputOf(el), 'backgroundColor')).toEqual(resolveColor(el, 'var(--_bg)'))
    expect(colorOf(el, popupOf(el), 'backgroundColor')).toEqual(resolveColor(el, 'var(--_bg)'))
    expect(colorOf(el, chosen, 'color')).toEqual(resolveColor(el, 'var(--_text)'))
    expect(colorOf(el, checkbox, 'backgroundColor')).toEqual(resolveColor(el, 'var(--_accent)'))
    expect(colorOf(el, checkbox, 'color')).toEqual(resolveColor(el, 'var(--_on-accent)'))
    expect(colorOf(el, chosenButtons(el)[0] as HTMLElement, 'color')).toEqual(resolveColor(el, 'var(--_text)'))
  })
})

describe('design tokens', () => {
  it('lets consumers override the shared tokens from any ancestor, including :root', async () => {
    document.documentElement.style.setProperty('--tes-color-border', 'rgb(255, 0, 0)')
    const el = await renderInScheme('light')
    await expect.poll(() => chosenButtons(el)).toHaveLength(2)

    expect(getComputedStyle(inputOf(el)).borderTopColor).toBe('rgb(255, 0, 0)')
    expect(getComputedStyle(chosenButtons(el)[0] as HTMLElement).borderTopColor).toBe('rgb(255, 0, 0)')
  })
})

describe('parts', () => {
  it.each(['field', 'label', 'input', 'popup', 'listbox', 'hint', 'error', 'chosen-count', 'chosen-list'])(
    'exposes %s once',
    async (name) => {
      const el = await renderMultiselect('hint="Where you have lived"')
      el.value = ['ES']

      await expect.poll(() => el.shadowRoot?.querySelectorAll(`[part="${name}"]`).length).toBe(1)
    },
  )

  it('expose the options, their checkboxes, the titles of the groups and the chosen options', async () => {
    const el = await renderMultiselect('', PROVINCES)
    el.value = ['SE', 'SO']
    await openList(el)
    const count = (selector: string) => el.shadowRoot?.querySelectorAll(selector).length

    expect(count('[part~="option"]')).toBe(4)
    expect(count('[part~="option-selected"]')).toBe(2)
    expect(count('[part="checkbox"]')).toBe(4)
    expect(count('[part="group-label"]')).toBe(2)
    expect(count('[part="chosen-option"]')).toBe(2)
  })
})

describe('custom states', () => {
  it('is :state(empty) until an option is chosen, whatever is typed', async () => {
    const el = await renderMultiselect()
    await search(el, 'f')
    expect(el.matches(':state(empty)')).toBe(true)

    el.value = ['ES']
    await expect.poll(() => el.matches(':state(empty)')).toBe(false)
  })

  it('is :state(open) while the list is open, and :state(invalid) while an error is shown', async () => {
    const el = await renderMultiselect()
    await search(el, 'fin')
    await expect.poll(() => el.matches(':state(open)')).toBe(true)
    expect(el.matches(':state(invalid)')).toBe(false)

    await leave(el)
    await expect.poll(() => el.matches(':state(invalid)')).toBe(true)
    expect(el.matches(':state(open)')).toBe(false)
  })
})

describe('sizes', () => {
  it('make the options and the chosen ones at least 44px high', async () => {
    const el = await renderInScheme('light')
    await openList(el)

    for (const element of [...optionElements(el), ...chosenButtons(el)]) {
      expect(element.getBoundingClientRect().height).toBeGreaterThanOrEqual(44)
    }
  })
})
