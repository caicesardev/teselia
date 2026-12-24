import { REQUIRED_TOKEN_CONTRASTS, contrastRatio, resolveColor } from '@teselia/shared/test'
import { afterEach, describe, expect, it } from 'vitest'
import type { TesFileElement } from '../../src/index'
import {
  chooseButton,
  chooseFiles,
  drag,
  dragged,
  errorText,
  fileOf,
  removeButtons,
  renderFile,
  renderInForm,
  rowsOf,
  shadowElement,
} from '../support/file'

const addedStyles: HTMLStyleElement[] = []

function addPageStyles(css: string): void {
  const style = document.createElement('style')
  style.textContent = css
  document.head.append(style)
  addedStyles.push(style)
}

function parts(el: TesFileElement, name: string): HTMLElement[] {
  return [...(el.shadowRoot?.querySelectorAll<HTMLElement>(`[part~="${name}"]`) ?? [])]
}

async function renderInScheme(colorScheme: 'light' | 'dark'): Promise<TesFileElement> {
  const el = await renderFile()
  ;(el.parentElement as HTMLElement).style.colorScheme = colorScheme
  return el
}

const styleOfArea = (el: TesFileElement) => getComputedStyle(shadowElement(el, '.area'))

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

  it('keeps every text readable on the background of hovering and dragging', async () => {
    const el = await renderInScheme(scheme)

    for (const text of ['--_text', '--_muted', '--_accent']) {
      expect(contrastRatio(el, `var(${text})`, 'var(--_hover)'), text).toBeGreaterThanOrEqual(4.5)
    }
  })

  it('paints the area with the scheme palette', async () => {
    const el = await renderInScheme(scheme)
    const opposite = await renderInScheme(scheme === 'light' ? 'dark' : 'light')

    const background = (file: TesFileElement) => resolveColor(file, styleOfArea(file).backgroundColor)
    expect(background(el)).toEqual(resolveColor(el, 'var(--_bg)'))
    expect(background(el)).not.toEqual(background(opposite))
  })
})

describe('design tokens', () => {
  it('lets consumers override the shared tokens from any ancestor, including :root', async () => {
    document.documentElement.style.setProperty('--tes-color-border', 'rgb(255, 0, 0)')

    expect(styleOfArea(await renderFile()).borderTopColor).toBe('rgb(255, 0, 0)')
  })

  it('applies radius and font tokens set on the element', async () => {
    const el = await renderFile()

    el.style.setProperty('--tes-radius', '12px')
    el.style.setProperty('--tes-font-family', 'monospace')

    expect(styleOfArea(el).borderTopLeftRadius).toBe('12px')
    expect(getComputedStyle(chooseButton(el)).fontFamily).toContain('monospace')
  })
})

describe('size', () => {
  it('has buttons at least 44px tall', async () => {
    const el = await renderFile()
    chooseFiles(el, fileOf('a'))
    await expect.poll(() => removeButtons(el).length).toBe(1)

    for (const button of [chooseButton(el), ...removeButtons(el)]) {
      expect(button.getBoundingClientRect().height).toBeGreaterThanOrEqual(44)
      expect(button.getBoundingClientRect().width).toBeGreaterThanOrEqual(44)
    }
  })

  it.each(['block', 'grid', 'flex'])('keeps its width when files are added, in a %s container', async (display) => {
    const el = await renderFile()
    Object.assign((el.parentElement as HTMLElement).style, { display, justifyItems: 'start', inlineSize: '400px' })
    expect(el.getBoundingClientRect().width).toBe(400)

    chooseFiles(el, fileOf(`${'long-name-'.repeat(20)}.pdf`))
    await expect.poll(() => rowsOf(el).length).toBe(1)

    expect(el.getBoundingClientRect().width).toBe(400)
  })
})

describe('parts', () => {
  it.each([
    ['field', 1],
    ['label', 1],
    ['area', 1],
    ['button', 1],
    ['drop-text', 1],
    ['hint', 1],
    ['error', 1],
    ['notice', 1],
    ['list', 1],
    ['file', 2],
    ['file-name', 2],
    ['file-size', 2],
    ['file-error', 1],
    ['remove', 2],
  ])('exposes %s, %i time(s)', async (name, count) => {
    const el = await renderFile('multiple hint="PDF only"')
    chooseFiles(el, fileOf('cv.pdf'), fileOf('empty.pdf', { size: 0 }))
    chooseFiles(el, fileOf('cv.pdf'))

    await expect.poll(() => parts(el, name).length).toBe(count)
  })

  it('lets page styles reach the list through ::part()', async () => {
    addPageStyles('tes-file::part(file) { background-color: rgb(1, 2, 3); }')
    const el = await renderFile()
    chooseFiles(el, fileOf('cv.pdf'))
    await expect.poll(() => rowsOf(el).length).toBe(1)

    expect(getComputedStyle(rowsOf(el)[0] as HTMLElement).backgroundColor).toBe('rgb(1, 2, 3)')
  })
})

describe('custom states', () => {
  it('is :state(empty) until there is a file', async () => {
    const el = await renderFile()
    expect(el.matches(':state(empty)')).toBe(true)

    chooseFiles(el, fileOf('cv.pdf'))
    await expect.poll(() => el.matches(':state(empty)')).toBe(false)

    el.files = []
    await expect.poll(() => el.matches(':state(empty)')).toBe(true)
  })

  it('is :state(invalid) only while an error is shown, like :user-invalid', async () => {
    const { el } = await renderInForm('required')
    expect(el.matches(':state(invalid)')).toBe(false)

    el.reportValidity()
    await expect.poll(() => el.matches(':state(invalid)')).toBe(true)
    expect(errorText(el)).not.toBe('')

    chooseFiles(el, fileOf('cv.pdf'))
    await expect.poll(() => el.matches(':state(invalid)')).toBe(false)
  })

  it('lets page styles combine :state() with ::part()', async () => {
    addPageStyles('tes-file:state(dragging)::part(area) { background-color: rgb(7, 8, 9); }')
    const el = await renderFile()

    drag(shadowElement(el, '.area'), 'dragenter', dragged(fileOf('cv.pdf')))

    await expect.poll(() => styleOfArea(el).backgroundColor).toBe('rgb(7, 8, 9)')
  })
})
