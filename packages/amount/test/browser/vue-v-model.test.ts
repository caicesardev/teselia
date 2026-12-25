import { afterEach, describe, expect, it } from 'vitest'
import { userEvent } from 'vitest/browser'
import { createApp, h, nextTick, ref, vModelText, withDirectives } from 'vue'
import type { TesAmountElement } from '../../src/index'
import '../../src/index'
import { inputOf, typeAmount } from '../support/amount'

async function mountWithLazyVModel(initial: string) {
  const model = ref(initial)
  const container = document.createElement('main')
  container.lang = 'es'
  document.body.append(container)

  createApp({
    render: () =>
      withDirectives(
        h('tes-amount', {
          label: 'Alquiler',
          currency: 'EUR',
          'data-model': model.value,
          'onUpdate:modelValue': (value: string) => {
            model.value = value
          },
        }),
        [[vModelText, model.value, '', { lazy: true }]],
      ),
  }).mount(container)

  const el = container.querySelector('tes-amount') as TesAmountElement
  await expect.poll(() => inputOf(el)).toBeTruthy()
  return { el, model }
}

afterEach(() => {
  document.body.innerHTML = ''
})

describe('Vue v-model.lazy', () => {
  it('fills the field from the initial model value', async () => {
    const { el } = await mountWithLazyVModel('1234.5')

    expect(inputOf(el).value).toBe('1234,50')
  })

  it('updates the model only on leaving the field', async () => {
    const { el, model } = await mountWithLazyVModel('')

    await typeAmount(el, '1.234')
    expect(model.value).toBe('')

    await userEvent.tab()
    expect(model.value).toBe('1234.00')
    await expect.poll(() => inputOf(el).value).toBe('1234,00')
  })

  it('does not erase a text that cannot be read', async () => {
    const { el, model } = await mountWithLazyVModel('12')

    await typeAmount(el, 'abc')
    await userEvent.tab()
    await nextTick()

    expect(model.value).toBe('')
    expect(inputOf(el).value).toBe('abc')
  })

  it('updates the field when the model changes', async () => {
    const { el, model } = await mountWithLazyVModel('')

    model.value = '99.9'
    await expect.poll(() => inputOf(el).value).toBe('99,90')

    expect(el.value).toBe('99.90')
  })
})
