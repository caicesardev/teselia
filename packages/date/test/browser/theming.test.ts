import { REQUIRED_TOKEN_CONTRASTS, contrastRatio, resolveColor } from '@teselia/shared/test'
import { afterEach, describe, expect, it } from 'vitest'
import type { TesDateElement } from '../../src/index'
import { fieldOf, fieldsOf, renderDate, renderInForm, typeDate } from '../support/date'

const addedStyles: HTMLStyleElement[] = []

function addPageStyles(css: string): void {
  const style = document.createElement('style')
  style.textContent = css
  document.head.append(style)
  addedStyles.push(style)
}

function parts(el: TesDateElement, name: string): HTMLElement[] {
  return [...(el.shadowRoot?.querySelectorAll<HTMLElement>(`[part~="${name}"]`) ?? [])]
}

async function renderInScheme(colorScheme: 'light' | 'dark'): Promise<TesDateElement> {
  const el = await renderDate()
  ;(el.parentElement as HTMLElement).style.colorScheme = colorScheme
  return el
}

const styleOfDay = (el: TesDateElement) => getComputedStyle(fieldOf(el, 'day'))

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

  it('paints the fields with the scheme palette', async () => {
    const el = await renderInScheme(scheme)
    const opposite = await renderInScheme(scheme === 'light' ? 'dark' : 'light')

    const background = (date: TesDateElement) => resolveColor(date, styleOfDay(date).backgroundColor)
    expect(background(el)).toEqual(resolveColor(el, 'var(--_bg)'))
    expect(background(el)).not.toEqual(background(opposite))
  })
})

describe('design tokens', () => {
  it('lets consumers override the shared tokens from any ancestor, including :root', async () => {
    document.documentElement.style.setProperty('--tes-color-border', 'rgb(255, 0, 0)')

    expect(styleOfDay(await renderDate()).borderTopColor).toBe('rgb(255, 0, 0)')
  })

  it('applies radius and font tokens set on the element', async () => {
    const el = await renderDate()

    el.style.setProperty('--tes-radius', '12px')
    el.style.setProperty('--tes-font-family', 'monospace')

    expect(styleOfDay(el).borderTopLeftRadius).toBe('12px')
    expect(styleOfDay(el).fontFamily).toContain('monospace')
  })

  it('hints at the digits of each field with its width, in fields 44px tall', async () => {
    const el = await renderDate()
    const [day, month, year] = (['day', 'month', 'year'] as const).map((name) => fieldOf(el, name).getBoundingClientRect())

    expect(day?.width).toBe(month?.width)
    expect(year?.width).toBeGreaterThan(day?.width ?? Infinity)
    for (const field of [day, month, year]) {
      expect(field?.height).toBe(44)
      expect(field?.width).toBeGreaterThanOrEqual(44)
    }
  })
})

describe('parts', () => {
  it.each([
    ['field', 1],
    ['label', 1],
    ['group', 1],
    ['segment', 3],
    ['segment-label', 3],
    ['input', 3],
    ['hint', 1],
    ['error', 1],
    ['day', 2],
    ['month', 2],
    ['year', 2],
  ])('exposes %s, %i time(s)', async (name, count) => {
    const el = await renderDate('hint="As in your passport"')

    expect(parts(el, name)).toHaveLength(count)
  })

  it('lets page styles reach one field through ::part()', async () => {
    addPageStyles('tes-date::part(input year) { background-color: rgb(1, 2, 3); }')
    const el = await renderDate()

    expect(getComputedStyle(fieldOf(el, 'year')).backgroundColor).toBe('rgb(1, 2, 3)')
    expect(styleOfDay(el).backgroundColor).not.toBe('rgb(1, 2, 3)')
  })
})

describe('custom states', () => {
  it('is :state(empty) until there is any digit', async () => {
    const el = await renderDate()
    expect(el.matches(':state(empty)')).toBe(true)

    await typeDate(el, { month: '1' })
    expect(el.matches(':state(empty)')).toBe(false)

    el.value = ''
    expect(el.matches(':state(empty)')).toBe(false)
    await expect.poll(() => el.matches(':state(empty)')).toBe(true)
  })

  it('is :state(complete) only while the fields make a real date', async () => {
    const el = await renderDate()

    await typeDate(el, { day: '31', month: '2', year: '2026' })
    expect(el.matches(':state(complete)')).toBe(false)

    await typeDate(el, { day: '28' })
    await expect.poll(() => el.matches(':state(complete)')).toBe(true)
  })

  it('is :state(invalid) only while an error is shown, like :user-invalid', async () => {
    const { el, button } = await renderInForm('required')
    expect(el.checkValidity()).toBe(false)
    await typeDate(el, { day: '28', month: '2' })
    button.focus()
    await expect.poll(() => el.matches(':state(invalid)')).toBe(true)

    await typeDate(el, { year: '2026' })
    await expect.poll(() => el.matches(':state(invalid)')).toBe(false)
  })

  it('lets page styles combine :state() with ::part()', async () => {
    addPageStyles('tes-date:state(complete)::part(input) { border-color: rgb(7, 8, 9); }')
    const el = await renderDate('value="1990-12-25"')

    await expect.poll(() => fieldsOf(el).map((field) => getComputedStyle(field).borderTopColor)).toEqual([
      'rgb(7, 8, 9)',
      'rgb(7, 8, 9)',
      'rgb(7, 8, 9)',
    ])
  })
})
