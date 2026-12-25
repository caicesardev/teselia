import { afterEach, describe, expect, it, vi } from 'vitest'
import { page } from 'vitest/browser'
import { TesAmountElement, define } from '../../src/index'
import { controlOf, expectNoAxeViolations, inputOf, renderAmount, typeAmount } from '../support/amount'

const currencyOf = (el: TesAmountElement) => el.shadowRoot?.querySelector('.currency') as HTMLElement

afterEach(() => {
  document.body.innerHTML = ''
  vi.restoreAllMocks()
})

describe('<tes-amount> registration', () => {
  it('auto-registers as a form-associated custom element', () => {
    expect(customElements.get('tes-amount')).toBe(TesAmountElement)
    expect(TesAmountElement.formAssociated).toBe(true)
  })

  it('can be registered under a custom tag name too', () => {
    define('my-amount')

    expect(customElements.get('my-amount')?.prototype).toBeInstanceOf(TesAmountElement)
  })

  it('knows its form and its name', async () => {
    const el = await renderAmount('name="rent"', 'form')

    expect(el.form).toBe(el.closest('form'))
    expect(el.name).toBe('rent')
  })
})

describe('<tes-amount> accessibility', () => {
  it.each([
    ['en', 'Monthly rent Euro'],
    ['es', 'Monthly rent euro'],
  ])('names the currency after the label in %s', async (lang, name) => {
    await renderAmount(`lang="${lang}"`)

    await expect.element(page.getByRole('textbox', { name, exact: true })).toBeVisible()
  })

  it('takes another name for the currency', async () => {
    await renderAmount('text-currency="euros a month"')

    await expect.element(page.getByRole('textbox', { name: 'Monthly rent euros a month', exact: true })).toBeVisible()
  })

  it('hides the symbol from screen readers', async () => {
    const el = await renderAmount()

    expect(currencyOf(el).textContent).toBe('€')
    expect(currencyOf(el).getAttribute('aria-hidden')).toBe('true')
  })

  it('describes the field with its hint', async () => {
    const el = await renderAmount('hint="Without bills"')

    expect(inputOf(el).getAttribute('aria-describedby')).toBe('hint')
  })

  it('focuses the field from focus(), its label and its symbol', async () => {
    const el = await renderAmount()
    const isFocused = () => el.shadowRoot?.activeElement === inputOf(el)

    el.focus()
    expect(isFocused()).toBe(true)

    for (const selector of ['.label', '.currency']) {
      inputOf(el).blur()
      await page.elementLocator(el.shadowRoot?.querySelector(selector) as HTMLElement).click()
      expect(isFocused(), selector).toBe(true)
    }
  })

  it('keeps the focus when its symbol is clicked while typing', async () => {
    const el = await renderAmount()
    let changes = 0
    el.addEventListener('change', () => changes++)
    await typeAmount(el, '12')

    await page.elementLocator(currencyOf(el)).click()

    expect(el.shadowRoot?.activeElement).toBe(inputOf(el))
    expect(changes).toBe(0)
  })

  it.each(['', 'value="1234.5" hint="Without bills"', 'value="12" disabled', 'value="12" readonly', 'required'])(
    'has no axe violations with: %s',
    async (attributes) => {
      await expectNoAxeViolations(await renderAmount(attributes))
    },
  )
})

describe('<tes-amount> field', () => {
  it('asks phones for a decimal keypad, and browsers for no suggestions by default', async () => {
    const el = await renderAmount()

    expect(inputOf(el).type).toBe('text')
    expect(inputOf(el).inputMode).toBe('decimal')
    expect(inputOf(el).autocomplete).toBe('off')
  })

  it('exposes the purpose of the amount when the page declares it', async () => {
    const el = await renderAmount('autocomplete="transaction-amount"')

    expect(inputOf(el).getAttribute('autocomplete')).toBe('transaction-amount')
  })

  it.each([
    ['en', 'before'],
    ['es', 'after'],
  ])('puts the symbol where %s writes it: %s', async (lang, position) => {
    const el = await renderAmount(`lang="${lang}"`)
    const symbolIsFirst = currencyOf(el).getBoundingClientRect().left < inputOf(el).getBoundingClientRect().left

    expect(symbolIsFirst).toBe(position === 'before')
  })

  it('works without a valid currency, with a warning', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const el = await renderAmount()
    el.setAttribute('currency', '€')
    await expect.poll(() => currencyOf(el)).toBeNull()

    expect(warn).toHaveBeenCalledWith(expect.stringContaining('`currency`'))
    el.value = '12.5'
    expect(el.value).toBe('12.50')
    expect(inputOf(el).getAttribute('aria-labelledby')).toBe('label')
  })

  it('warns about a wrong number of decimals and ignores it', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const el = await renderAmount('decimals="9" value="12"')

    expect(warn).toHaveBeenCalledWith(expect.stringContaining('`decimals`'))
    expect(el.value).toBe('12.00')
  })

  it('has one box for the symbol and the amount', async () => {
    const el = await renderAmount()

    expect(controlOf(el).getBoundingClientRect().height).toBe(44)
  })
})
