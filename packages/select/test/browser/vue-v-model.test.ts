import { afterEach, describe, expect, it } from 'vitest'
import { createApp, h, ref, vModelText, withDirectives } from 'vue'
import type { TesSelectElement } from '../../src/index'
import '../../src/index'
import { inputOf, search } from '../support/select'

async function mountWithVModel(initial: string) {
  const model = ref(initial)
  const cities = ref(['Sevilla', 'Soria'])
  const container = document.createElement('main')
  document.body.append(container)

  createApp({
    render: () =>
      withDirectives(
        h(
          'tes-select',
          {
            label: 'City',
            'data-model': model.value,
            'onUpdate:modelValue': (value: string) => {
              model.value = value
            },
          },
          cities.value.map((city) => h('option', { key: city, value: city.toLowerCase() }, city)),
        ),
        [[vModelText, model.value]],
      ),
  }).mount(container)

  const el = container.querySelector('tes-select') as TesSelectElement
  await expect.poll(() => inputOf(el)).toBeTruthy()
  return { el, model, cities }
}

afterEach(() => {
  document.body.innerHTML = ''
})

describe('Vue v-model', () => {
  it('shows the initial model and follows it', async () => {
    const { el, model } = await mountWithVModel('soria')
    await expect.poll(() => inputOf(el).value).toBe('Soria')

    model.value = 'sevilla'
    await expect.poll(() => inputOf(el).value).toBe('Sevilla')
  })

  it('updates the model when an option is chosen', async () => {
    const { el, model } = await mountWithVModel('')
    await search(el, 'sev{Enter}')

    expect(model.value).toBe('sevilla')
  })

  it('keeps the search when Vue renders again with a value that has no option yet', async () => {
    const { el, cities } = await mountWithVModel('madrid')
    await search(el, 'so')
    cities.value = ['Sevilla', 'Soria', 'Cádiz']
    await expect.poll(() => el.children.length).toBe(3)

    expect(inputOf(el).value).toBe('so')
  })

  it('follows a list that Vue changes', async () => {
    const { el, model, cities } = await mountWithVModel('')
    cities.value = ['Cádiz']
    await expect.poll(() => el.children.length).toBe(1)
    await search(el, 'cadiz{Enter}')

    expect(model.value).toBe('cádiz')
  })
})
