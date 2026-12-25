import { afterEach, describe, expect, it } from 'vitest'
import { userEvent } from 'vitest/browser'
import {
  COUNTRIES,
  errorText,
  fillFromBrowser,
  inputOf,
  isListOpen,
  leave,
  recordEvents,
  renderInForm,
  renderSelect,
  search,
} from '../support/select'

afterEach(() => {
  document.body.innerHTML = ''
})

describe('value', () => {
  it('is empty at first, instead of the first option', async () => {
    const { el, form } = await renderInForm()

    expect(el.value).toBe('')
    expect(new FormData(form).get('country')).toBe('')
  })

  it('comes from the attribute, which wins over <option selected>', async () => {
    const options = '<option selected>One</option><option>Two</option>'

    expect((await renderSelect('', options)).value).toBe('One')
    expect((await renderSelect('value="Two"', options)).value).toBe('Two')
  })

  it('can be set from code, and an unknown one empties the field', async () => {
    const { el, form } = await renderInForm('value="ES"')

    el.value = 'KR'
    expect(new FormData(form).get('country')).toBe('KR')
    await expect.poll(() => inputOf(el).value).toBe('South Korea')

    el.value = 'XX'
    expect(el.value).toBe('')
    await expect.poll(() => inputOf(el).value).toBe('')
  })

  it('waits for its option, and comes back with it', async () => {
    const { el, form } = await renderInForm('value="PT"')
    expect(el.value).toBe('')

    const portugal = new Option('Portugal', 'PT')
    el.append(portugal)
    expect(el.value).toBe('PT')
    await expect.poll(() => inputOf(el).value).toBe('Portugal')
    expect(new FormData(form).get('country')).toBe('PT')

    portugal.remove()
    await expect.poll(() => inputOf(el).value).toBe('')
    expect(el.value).toBe('')

    el.append(portugal)
    await expect.poll(() => inputOf(el).value).toBe('Portugal')
  })

  it('can be set right after adding its option', async () => {
    const el = await renderSelect('', '')
    el.append(new Option('Portugal', 'PT'))
    el.value = 'PT'

    expect(el.value).toBe('PT')
  })

  it('gives the chosen <option> element', async () => {
    const el = await renderSelect()
    expect(el.selectedOption).toBeNull()

    el.value = 'NL'
    expect(el.selectedOption).toBe(el.querySelector('option[value="NL"]'))
    expect(el.selectedOption?.dataset.keywords).toBe('Holland')
  })

  it('discards the search when it is set from code', async () => {
    const el = await renderSelect()
    await search(el, 'fin')
    el.value = 'ES'

    await expect.poll(() => inputOf(el).value).toBe('Spain')
    expect(isListOpen(el)).toBe(false)
  })
})

describe('events', () => {
  it('fire once per choice, in order, with the value', async () => {
    const el = await renderSelect()
    const events = recordEvents(el)

    await search(el, 'finl')
    expect(events).toEqual([])
    await userEvent.keyboard('{Enter}')
    await leave(el)

    expect(events).toEqual(['input:FI', 'change:FI'])
  })

  it('do not fire when the same option is chosen again, nor from code', async () => {
    const el = await renderSelect('value="FI"')
    const events = recordEvents(el)

    await search(el, 'finl{Enter}')
    el.value = 'ES'
    await leave(el)

    expect(events).toEqual([])
  })

  it('fire when the choice is removed or replaced by an unknown text', async () => {
    const el = await renderSelect('value="FI"')
    const events = recordEvents(el)

    await search(el, 'xx')
    await leave(el)
    expect(events).toEqual(['input:', 'change:'])

    await search(el, '')
    await leave(el)
    expect(events).toHaveLength(2)
  })
})

describe('validation', () => {
  it('blocks an empty required field and focuses it', async () => {
    const { el, form, submissions } = await renderInForm('required')
    form.requestSubmit()

    expect(submissions).toEqual([])
    expect(el.validity.valueMissing).toBe(true)
    await expect.poll(() => errorText(el)).toBe('Choose an option')
    expect(el.shadowRoot?.activeElement).toBe(inputOf(el))
    expect(inputOf(el).getAttribute('aria-describedby')).toBe('error')
  })

  it('does not complain when someone only passes by', async () => {
    const el = await renderSelect('required')
    inputOf(el).focus()
    await leave(el)

    expect(errorText(el)).toBe('')
  })

  it('complains when a required choice is removed', async () => {
    const el = await renderSelect('required value="ES"')
    await search(el, '')
    await leave(el)

    await expect.poll(() => errorText(el)).toBe('Choose an option')
  })

  it('blocks an unknown text even when the field is optional', async () => {
    const { el, form, submissions } = await renderInForm()
    await search(el, 'fin')
    await leave(el)
    form.requestSubmit()

    expect(submissions).toEqual([])
    expect(el.validationMessage).toBe('Choose an option from the list')
  })

  it('uses the texts of the page', async () => {
    const el = await renderSelect('required text-required="Elige un país" text-unknown="No está en la lista"')
    el.reportValidity()
    await expect.poll(() => errorText(el)).toBe('Elige un país')

    await search(el, 'fin')
    await leave(el)
    await expect.poll(() => errorText(el)).toBe('No está en la lista')
  })

  it('shows a custom error until the next edit', async () => {
    const el = await renderSelect('value="ES"')
    el.setCustomValidity('We do not deliver there')
    await expect.poll(() => errorText(el)).toBe('We do not deliver there')
    expect(el.validity.customError).toBe(true)

    await search(el, 'f')
    await expect.poll(() => errorText(el)).toBe('')
  })
})

describe('reset, disabled and restore', () => {
  it('goes back to the initial option and hides the errors', async () => {
    const { el, form } = await renderInForm('value="ES"')
    await search(el, 'fin')
    await leave(el)
    await expect.poll(() => errorText(el)).not.toBe('')

    form.reset()

    expect(el.value).toBe('ES')
    await expect.poll(() => inputOf(el).value).toBe('Spain')
    await expect.poll(() => errorText(el)).toBe('')
  })

  it('is disabled by its fieldset and not submitted', async () => {
    const container = document.createElement('form')
    container.innerHTML = `<fieldset disabled><tes-select name="country" label="Country" value="ES">${COUNTRIES}</tes-select></fieldset>`
    document.body.append(container)
    const el = container.querySelector('tes-select') as HTMLElementTagNameMap['tes-select']

    await expect.poll(() => inputOf(el)?.disabled).toBe(true)
    expect(new FormData(container).has('country')).toBe(false)
  })

  it('restores a choice or the text that was not an option', async () => {
    const el = await renderSelect()

    el.formStateRestoreCallback('value:KR', 'restore')
    await expect.poll(() => inputOf(el).value).toBe('South Korea')

    el.formStateRestoreCallback('text:fin', 'restore')
    await expect.poll(() => inputOf(el).value).toBe('fin')
    expect(el.validity.badInput).toBe(true)
  })
})

describe('autofill', () => {
  it('passes the purpose to the field, off by default', async () => {
    expect(inputOf(await renderSelect()).getAttribute('autocomplete')).toBe('off')
    const el = await renderSelect('autocomplete="country-name"')
    expect(inputOf(el).getAttribute('autocomplete')).toBe('country-name')
  })

  it.each([
    ['its name', 'spain'],
    ['its value', 'ES'],
  ])('chooses an option from %s while the field is not focused', async (_kind, text) => {
    const el = await renderSelect()
    const events = recordEvents(el)
    fillFromBrowser(el, text)

    expect(el.value).toBe('ES')
    await expect.poll(() => inputOf(el).value).toBe('Spain')
    expect(isListOpen(el)).toBe(false)
    expect(events).toEqual(['input:ES', 'change:ES'])
  })

  it('shows the full name again when the browser fills the option that was already chosen', async () => {
    const el = await renderSelect('value="ES"')
    fillFromBrowser(el, 'spain')

    await expect.poll(() => inputOf(el).value).toBe('Spain')
  })

  it('keeps an unknown text with its error at once', async () => {
    const el = await renderSelect()
    fillFromBrowser(el, 'Atlantis')

    await expect.poll(() => errorText(el)).toBe('Choose an option from the list')
    expect(inputOf(el).value).toBe('Atlantis')
    expect(isListOpen(el)).toBe(false)
  })
})
