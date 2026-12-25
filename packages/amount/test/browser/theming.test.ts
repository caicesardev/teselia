import { REQUIRED_TOKEN_CONTRASTS, contrastRatio, resolveColor } from '@teselia/shared/test'
import { afterEach, describe, expect, it } from 'vitest'
import type { TesAmountElement } from '../../src/index'
import { controlOf, inputOf, renderAmount, typeAndLeave } from '../support/amount'

const addedStyles: HTMLStyleElement[] = []

function addPageStyles(css: string): void {
  const style = document.createElement('style')
  style.textContent = css
  document.head.append(style)
  addedStyles.push(style)
}

async function renderInScheme(colorScheme: 'light' | 'dark'): Promise<TesAmountElement> {
  const el = await renderAmount()
  ;(el.parentElement as HTMLElement).style.colorScheme = colorScheme
  return el
}

const styleOfControl = (el: TesAmountElement) => getComputedStyle(controlOf(el))

afterEach(() => {
  document.body.innerHTML = ''
  document.documentElement.style.removeProperty('--tes-color-border')
  for (const style of addedStyles.splice(0)) style.remove()
})

describe.each(['light', 'dark'] as const)('default design tokens in %s color scheme', (scheme) => {
  it.each(REQUIRED_TOKEN_CONTRASTS)('%s on %s meets %s:1', async (foreground, background, minimum) => {
    const el = await renderInScheme(scheme)

    expect(contrastRatio(el, `var(${foreground})`, `var(${background})`)).toBeGreaterThanOrEqual(minimum)
  })

  it('paints the box with the scheme palette', async () => {
    const el = await renderInScheme(scheme)
    const opposite = await renderInScheme(scheme === 'light' ? 'dark' : 'light')

    const background = (amount: TesAmountElement) => resolveColor(amount, styleOfControl(amount).backgroundColor)
    expect(background(el)).toEqual(resolveColor(el, 'var(--_bg)'))
    expect(background(el)).not.toEqual(background(opposite))
  })
})

describe('design tokens', () => {
  it('lets consumers override the shared tokens from any ancestor, including :root', async () => {
    document.documentElement.style.setProperty('--tes-color-border', 'rgb(255, 0, 0)')

    expect(styleOfControl(await renderAmount()).borderTopColor).toBe('rgb(255, 0, 0)')
  })

  it('applies radius and font tokens set on the element', async () => {
    const el = await renderAmount()

    el.style.setProperty('--tes-radius', '12px')
    el.style.setProperty('--tes-font-family', 'monospace')

    expect(styleOfControl(el).borderTopLeftRadius).toBe('12px')
    expect(getComputedStyle(inputOf(el)).fontFamily).toContain('monospace')
  })
})

describe('parts', () => {
  it.each(['field', 'label', 'control', 'currency', 'input', 'hint', 'error'])('exposes %s once', async (name) => {
    const el = await renderAmount('hint="Without bills"')

    expect(el.shadowRoot?.querySelectorAll(`[part="${name}"]`)).toHaveLength(1)
  })

  it('let a page align the amount to the end', async () => {
    addPageStyles('tes-amount::part(input) { text-align: end; }')

    expect(getComputedStyle(inputOf(await renderAmount())).textAlign).toBe('end')
  })
})

describe('custom states', () => {
  it('is :state(empty) until there is any text', async () => {
    const el = await renderAmount()
    expect(el.matches(':state(empty)')).toBe(true)

    await typeAndLeave(el, 'a')
    await expect.poll(() => el.matches(':state(empty)')).toBe(false)
  })

  it('is :state(invalid) only while an error is shown', async () => {
    const el = await renderAmount('required')
    expect(el.checkValidity()).toBe(false)
    await expect.poll(() => el.matches(':state(invalid)')).toBe(true)

    await typeAndLeave(el, '12')
    await expect.poll(() => el.matches(':state(invalid)')).toBe(false)
  })
})
