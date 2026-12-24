import { afterEach, describe, expect, it, vi } from 'vitest'
import { userEvent } from 'vitest/browser'
import { createApp, h, nextTick, ref, vModelText, withDirectives } from 'vue'
import type { TesDateElement } from '../../src/index'
import { errorText, expectNoAxeViolations, fieldOf, fieldsOf, pasteText, renderDate, renderInForm, textsOf, typeDate } from '../support/date'

type Recorded = { type: string; custom: boolean; bubbles: boolean; composed: boolean; detail: unknown }

function recordEvents(target: EventTarget, names = ['input', 'change']): Recorded[] {
  const recorded: Recorded[] = []
  for (const name of names) {
    target.addEventListener(name, (event) => {
      const { type, bubbles, composed } = event
      recorded.push({ type, custom: event instanceof CustomEvent, bubbles, composed, detail: (event as CustomEvent).detail })
    })
  }
  return recorded
}

afterEach(() => {
  document.body.innerHTML = ''
  vi.restoreAllMocks()
})

describe('value', () => {
  it('is an ISO date only while the fields make a real date', async () => {
    const { el, form } = await renderInForm()
    const formValue = () => new FormData(form).get('birth')

    await typeDate(el, { day: '31', month: '2' })
    expect([el.value, el.complete, formValue()]).toEqual(['', false, ''])

    await typeDate(el, { year: '2026' })
    expect([el.value, el.complete, formValue()]).toEqual(['', false, ''])

    await typeDate(el, { day: '28' })
    expect([el.value, el.complete, formValue()]).toEqual(['2026-02-28', true, '2026-02-28'])
  })

  it('fills the fields from the attribute and from the property', async () => {
    const el = await renderDate('value="1990-12-25"')
    expect(textsOf(el)).toEqual(['25', '12', '1990'])

    el.value = '2001-02-03'
    await expect.poll(() => textsOf(el)).toEqual(['03', '02', '2001'])

    el.value = ''
    await expect.poll(() => textsOf(el)).toEqual(['', '', ''])
  })

  it('empties the fields and warns when the value is not a real date', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const el = await renderDate('value="1990-12-25"')

    el.value = '2026-02-31'

    expect(el.value).toBe('')
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('"2026-02-31" is not a real date'))
  })

  it('follows the value attribute only until the date is edited, like a native input', async () => {
    const el = await renderDate('value="1990-12-25"')
    el.setAttribute('value', '1991-12-25')
    expect(el.value).toBe('1991-12-25')
    await expect.poll(() => fieldOf(el, 'year').value).toBe('1991')

    await typeDate(el, { year: '2000' })
    el.setAttribute('value', '1992-12-25')

    expect(el.value).toBe('2000-12-25')
    expect(el.defaultValue).toBe('1992-12-25')
  })
})

describe('events', () => {
  it('fires input for every edit, also while the date is partial, as one bubbling and composed CustomEvent', async () => {
    const el = await renderDate('lang="en-GB"')
    const recorded = recordEvents(document, ['input'])

    await typeDate(el, { day: '5', month: '3', year: '1990' })

    const common = { type: 'input', custom: true, bubbles: true, composed: true }
    expect(recorded).toHaveLength(6)
    expect(recorded[0]).toEqual({ ...common, detail: { value: '', complete: false } })
    expect(recorded.at(-1)).toEqual({ ...common, detail: { value: '1990-03-05', complete: true } })
  })

  it('fires input once for a pasted date, and not for a rejected letter', async () => {
    const el = await renderDate()
    const recorded = recordEvents(el, ['input'])

    pasteText(fieldOf(el, 'day'), '1990-12-25')
    await typeDate(el, {})
    fieldOf(el, 'day').focus()
    await userEvent.keyboard('{End}x')

    expect(recorded.map((event) => event.detail)).toEqual([{ value: '1990-12-25', complete: true }])
  })

  it('lets a listener read the new form value and validity right away', async () => {
    const { el, form } = await renderInForm('required')
    const seen: unknown[] = []
    el.addEventListener('input', () => seen.push([new FormData(form).get('birth'), el.checkValidity()]))

    pasteText(fieldOf(el, 'day'), '1990-12-25')

    expect(seen).toEqual([['1990-12-25', true]])
  })

  it('fires change when focus leaves the group with another date, not between its fields', async () => {
    const { el, button } = await renderInForm()
    const recorded = recordEvents(document, ['change'])

    await typeDate(el, { day: '5', month: '3', year: '1990' })
    expect(recorded).toEqual([])

    button.focus()
    expect(recorded).toEqual([
      { type: 'change', custom: true, bubbles: true, composed: true, detail: { value: '1990-03-05', complete: true } },
    ])

    fieldOf(el, 'day').focus()
    button.focus()
    expect(recorded).toHaveLength(1)
  })

  it('fires nothing for a value set from code or a reset', async () => {
    const { el, form } = await renderInForm()
    const recorded = recordEvents(el)

    el.value = '1990-12-25'
    form.reset()

    expect(recorded).toEqual([])
  })
})

describe('form lifecycle', () => {
  it('submits with Enter from any field, after change', async () => {
    const { el, submissions } = await renderInForm()
    const recorded = recordEvents(el, ['change'])

    await typeDate(el, { day: '5', month: '3', year: '1990' })
    await userEvent.keyboard('{Enter}')

    expect(submissions).toEqual(['1990-03-05'])
    expect(recorded).toHaveLength(1)
  })

  it('goes back to the default value on reset, and clears the errors', async () => {
    const { el, form } = await renderInForm('value="1990-12-25" required')
    await typeDate(el, { month: '' })
    el.reportValidity()
    await expect.poll(() => errorText(el)).not.toBe('')

    form.reset()

    expect(el.value).toBe('1990-12-25')
    await expect.poll(() => errorText(el)).toBe('')
    await expect.poll(() => textsOf(el)).toEqual(['25', '12', '1990'])
  })

  it('restores a partial date after going back in history', async () => {
    const { el } = await renderInForm()

    el.formStateRestoreCallback('19-12-', 'restore')

    await expect.poll(() => textsOf(el)).toEqual(['', '12', '19'])
    el.setAttribute('value', '1990-12-25')
    await nextTick()
    expect(textsOf(el)).toEqual(['', '12', '19'])
  })

  it('saves the three texts as the form state, also when the date is partial', async () => {
    const { el } = await renderInForm()
    const saved = vi.spyOn(el.internals, 'setFormValue')

    await typeDate(el, { month: '1' })

    expect(saved).toHaveBeenLastCalledWith('', '-1-')
  })

  it.each([
    ['disabled', (el: TesDateElement) => (el.disabled = true)],
    ['inside a disabled fieldset', (el: TesDateElement) => ((el.parentElement as HTMLFieldSetElement).disabled = true)],
  ])('cannot be edited or submitted when it is %s', async (_name, disable) => {
    const el = await renderDate('name="birth" value="1990-12-25"', 'fieldset')
    const form = document.createElement('form')
    document.body.append(form)
    form.append(el.parentElement as HTMLElement)

    disable(el)

    await expect.poll(() => fieldsOf(el).every((field) => field.disabled)).toBe(true)
    expect(new FormData(form).has('birth')).toBe(false)
    await expectNoAxeViolations(el)
  })

  it('is still submitted when it is readonly, but cannot be edited or be invalid', async () => {
    const { el, form } = await renderInForm('readonly required value="1990-12-25"')

    await typeDate(el, { day: '7' })

    expect(new FormData(form).get('birth')).toBe('1990-12-25')
    el.value = ''
    expect(el.willValidate).toBe(false)
    expect(form.checkValidity()).toBe(true)
  })
})

describe('Vue v-model', () => {
  it('works in both directions, and a partial date does not empty the fields', async () => {
    const model = ref('1990-12-25')
    const container = document.createElement('main')
    document.body.append(container)
    const updateModel = { 'onUpdate:modelValue': (value: string) => (model.value = value) }
    createApp({
      render: () => withDirectives(h('tes-date', { label: 'Date', ...updateModel }), [[vModelText, model.value]]),
    }).mount(container)
    const el = container.querySelector('tes-date') as TesDateElement
    await expect.poll(() => fieldsOf(el).length).toBe(3)
    expect(el.value).toBe('1990-12-25')

    await typeDate(el, { month: '' })
    await nextTick()
    expect(model.value).toBe('')
    expect(textsOf(el)).toEqual(['25', '', '1990'])

    await typeDate(el, { month: '1' })
    expect(model.value).toBe('1990-01-25')

    model.value = '2001-02-03'
    await nextTick()
    expect(el.value).toBe('2001-02-03')
  })
})
