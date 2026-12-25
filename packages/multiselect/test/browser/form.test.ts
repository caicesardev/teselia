import { afterEach, describe, expect, it } from 'vitest'
import { userEvent } from 'vitest/browser'
import {
  COUNTRIES,
  chosenButtons,
  errorText,
  inputOf,
  isListOpen,
  leave,
  recordEvents,
  renderInForm,
  renderMultiselect,
  search,
  shownAsChosen,
} from '../support/multiselect'

const SOME_SELECTED = '<option value="1">One</option><option value="2" selected>Two</option><option value="3" selected>Three</option>'

afterEach(() => {
  document.body.innerHTML = ''
})

describe('value', () => {
  it('submits one entry per option, and none when it is empty', async () => {
    const { el, form } = await renderInForm()
    expect(el.value).toEqual([])
    expect(new FormData(form).has('countries')).toBe(false)

    el.value = ['KR', 'ES']
    expect(new FormData(form).getAll('countries')).toEqual(['KR', 'ES'])
  })

  it('submits nothing without a name, and follows a name that changes', async () => {
    const { el, form } = await renderInForm()
    el.value = ['ES']
    el.removeAttribute('name')
    expect([...new FormData(form)]).toEqual([])

    el.name = 'places'
    expect(new FormData(form).getAll('places')).toEqual(['ES'])
  })

  it('starts with the <option selected> ones', async () => {
    const el = await renderMultiselect('', SOME_SELECTED)

    expect(el.value).toEqual(['2', '3'])
    expect(shownAsChosen(el)).toEqual(['Two', 'Three'])
  })

  it('gives a copy, so changing it does not change the field', async () => {
    const el = await renderMultiselect()
    el.value = ['ES']
    el.value.push('FI')

    expect(el.value).toEqual(['ES'])
  })

  it('does not follow later changes in the array it was given', async () => {
    const el = await renderMultiselect()
    const values = ['ES']
    el.value = values
    values.push('FI')

    expect(el.value).toEqual(['ES'])
  })

  it('waits for the options that are missing, without losing them when others are chosen', async () => {
    const { el, form } = await renderInForm()
    el.value = ['PT', 'ES']
    expect(el.value).toEqual(['ES'])
    await search(el, 'finl{Enter}')
    expect(new FormData(form).getAll('countries')).toEqual(['ES', 'FI'])

    el.append(new Option('Portugal', 'PT'))
    expect(el.value).toEqual(['PT', 'ES', 'FI'])
    await expect.poll(() => shownAsChosen(el)).toEqual(['Portugal', 'Spain', 'Finland'])
  })

  it('gives the chosen <option> elements', async () => {
    const el = await renderMultiselect()
    el.value = ['NL', 'ES']

    expect(el.selectedOptions).toEqual([el.querySelector('[value="NL"]'), el.querySelector('[value="ES"]')])
  })
})

describe('events', () => {
  it('fire once per change, in order, with the value', async () => {
    const el = await renderMultiselect()
    const events = recordEvents(el)
    await search(el, 'finl')
    expect(events).toEqual([])

    await userEvent.keyboard('{Enter}')
    await userEvent.keyboard('spa{Enter}')
    expect(events).toEqual(['input:FI', 'change:FI', 'input:FI+ES', 'change:FI+ES'])

    chosenButtons(el)[0]?.click()
    expect(events.slice(4)).toEqual(['input:ES', 'change:ES'])
  })

  it('do not fire from code, nor when nothing changes', async () => {
    const el = await renderMultiselect()
    const events = recordEvents(el)
    el.value = ['FI']
    await search(el, 'finl{Enter}')
    await userEvent.keyboard('xx')
    await leave(el)

    expect(events).toEqual([])
  })
})

describe('validation', () => {
  it('blocks an empty required field and focuses it', async () => {
    const { el, form, submissions } = await renderInForm('required')
    form.requestSubmit()

    expect(submissions).toEqual([])
    expect(el.validity.valueMissing).toBe(true)
    await expect.poll(() => errorText(el)).toBe('Choose at least one option')
    expect(el.shadowRoot?.activeElement).toBe(inputOf(el))
  })

  it('lets people go over the maximum, with an error until they remove one', async () => {
    const { el, form, submissions } = await renderInForm('max-options="1"')
    await search(el, 'finl{Enter}')
    await userEvent.keyboard('spa{Enter}')
    expect(el.value).toEqual(['FI', 'ES'])
    form.requestSubmit()

    expect(submissions).toEqual([])
    expect(el.validity.tooLong).toBe(true)
    await expect.poll(() => errorText(el)).toBe('Choose no more than 1 options')

    chosenButtons(el)[0]?.click()
    await expect.poll(() => errorText(el)).toBe('')
    expect(el.validity.valid).toBe(true)
  })

  it('waits until the focus leaves the whole component', async () => {
    const { el, button } = await renderInForm('max-options="1"')
    el.value = ['ES']
    await search(el, 'finl{Enter}')
    await expect.poll(() => chosenButtons(el)).toHaveLength(2)
    chosenButtons(el)[0]?.focus()
    chosenButtons(el)[1]?.focus()
    await new Promise((resolve) => setTimeout(resolve, 50))
    expect(errorText(el)).toBe('')

    button.focus()
    await expect.poll(() => errorText(el)).toBe('Choose no more than 1 options')
  })

  it('does not complain when someone only passes by', async () => {
    const el = await renderMultiselect('required')
    inputOf(el).focus()
    await leave(el)

    expect(errorText(el)).toBe('')
  })

  it('complains when the last required option is removed', async () => {
    const { el, button } = await renderInForm('required')
    el.value = ['ES']
    await expect.poll(() => chosenButtons(el)).toHaveLength(1)
    chosenButtons(el)[0]?.click()
    button.focus()

    await expect.poll(() => errorText(el)).toBe('Choose at least one option')
  })

  it('shows a custom error until the next change', async () => {
    const el = await renderMultiselect()
    el.value = ['ES', 'FI']
    el.setCustomValidity('We do not work there')
    await expect.poll(() => errorText(el)).toBe('We do not work there')

    chosenButtons(el)[0]?.click()
    await expect.poll(() => errorText(el)).toBe('')
  })
})

describe('reset, disabled, read-only and restore', () => {
  it('goes back to the initial options and hides the errors', async () => {
    const { el, form } = await renderInForm('', SOME_SELECTED)
    el.value = ['1']
    await search(el, 'fin')
    await leave(el)
    await expect.poll(() => errorText(el)).not.toBe('')
    form.reset()

    expect(el.value).toEqual(['2', '3'])
    await expect.poll(() => inputOf(el).value).toBe('')
    await expect.poll(() => errorText(el)).toBe('')
  })

  it('is disabled by its fieldset and not submitted', async () => {
    const form = document.createElement('form')
    form.innerHTML = `<fieldset disabled><tes-multiselect name="countries" label="Countries">${COUNTRIES}</tes-multiselect></fieldset>`
    document.body.append(form)
    const el = form.querySelector('tes-multiselect') as HTMLElementTagNameMap['tes-multiselect']
    el.value = ['ES']

    await expect.poll(() => inputOf(el)?.disabled).toBe(true)
    expect(chosenButtons(el)[0]?.disabled).toBe(true)
    expect(new FormData(form).has('countries')).toBe(false)
  })

  it('shows plain text instead of buttons when it is read-only, and is submitted', async () => {
    const { el, form } = await renderInForm('readonly')
    el.value = ['ES']

    await expect.poll(() => shownAsChosen(el)).toEqual(['Spain'])
    expect(chosenButtons(el)).toHaveLength(0)
    expect(new FormData(form).getAll('countries')).toEqual(['ES'])
  })

  it('restores the options and the text that was not one', async () => {
    const el = await renderMultiselect()
    const saved = new FormData()
    saved.append('value', 'KR')
    saved.append('value', 'ES')
    saved.append('text', 'fin')
    el.formStateRestoreCallback(saved, 'restore')

    expect(el.value).toEqual(['KR', 'ES'])
    await expect.poll(() => inputOf(el).value).toBe('fin')
    expect(el.validity.badInput).toBe(true)
  })
})

describe('text written while the field is not focused', () => {
  it('adds the option, or keeps the text, without opening the list', async () => {
    const el = await renderMultiselect()
    for (const text of ['spain', 'Atlantis']) {
      inputOf(el).value = text
      inputOf(el).dispatchEvent(new InputEvent('input', { bubbles: true, composed: true }))
    }

    expect(el.value).toEqual(['ES'])
    await expect.poll(() => inputOf(el).value).toBe('Atlantis')
    expect(el.validity.badInput).toBe(true)
    expect(isListOpen(el)).toBe(false)
  })
})
