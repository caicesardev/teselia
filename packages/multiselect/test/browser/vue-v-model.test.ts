import { afterEach, describe, expect, it } from 'vitest'
import { createApp, h, ref, vModelText, withDirectives } from 'vue'
import type { TesMultiselectElement } from '../../src/index'
import { chosenButtons, inputOf, search, shownAsChosen } from '../support/multiselect'

async function mountWithVModel(initial: string[]) {
  const model = ref(initial)
  const cities = ref(['Sevilla', 'Soria', 'Cádiz'])
  const container = document.createElement('main')
  document.body.append(container)

  createApp({
    render: () =>
      withDirectives(
        h(
          'tes-multiselect',
          {
            label: 'Cities',
            'onUpdate:modelValue': (value: string[]) => {
              model.value = value
            },
          },
          cities.value.map((city) => h('option', { key: city, value: city.toLowerCase() }, city)),
        ),
        [[vModelText, model.value]],
      ),
  }).mount(container)

  const el = container.querySelector('tes-multiselect') as TesMultiselectElement
  await expect.poll(() => inputOf(el)).toBeTruthy()
  return { el, model, cities }
}

afterEach(() => {
  document.body.innerHTML = ''
})

describe('Vue v-model', () => {
  it('shows the initial model and follows it', async () => {
    const { el, model } = await mountWithVModel(['soria'])
    await expect.poll(() => shownAsChosen(el)).toEqual(['Soria'])

    model.value = ['sevilla', 'soria']
    await expect.poll(() => shownAsChosen(el)).toEqual(['Sevilla', 'Soria'])
  })

  it('updates the model when options are added and removed', async () => {
    const { el, model } = await mountWithVModel([])
    await search(el, 'sev{Enter}')
    expect(model.value).toEqual(['sevilla'])

    await search(el, 'sor{Enter}')
    expect(model.value).toEqual(['sevilla', 'soria'])

    chosenButtons(el)[0]?.click()
    expect(model.value).toEqual(['soria'])
  })

  it('keeps the search and the chosen options when Vue renders again', async () => {
    const { el, cities } = await mountWithVModel([])
    await search(el, 'sev{Enter}')
    await search(el, 'so')
    cities.value = [...cities.value, 'Madrid']
    await expect.poll(() => el.children.length).toBe(4)

    expect(inputOf(el).value).toBe('so')
    expect(el.value).toEqual(['sevilla'])
  })
})
