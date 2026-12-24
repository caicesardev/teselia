<template>
  <div class="demo-stack">
    <section v-for="variant in VARIANTS" :key="variant.id">
      <h2>{{ variant.title }}</h2>
      <form class="demo" method="post" action="/spikes/birthday-autofill" target="spike-sink" @submit="reportSubmission(variant.id)" @input="showValues(variant.id, $event)">
        <div class="demo-field">
          <label :for="`${variant.id}-name`">Full name</label>
          <input :id="`${variant.id}-name`" name="name" autocomplete="name" />
        </div>
        <div class="demo-field">
          <label :for="`${variant.id}-email`">Email</label>
          <input :id="`${variant.id}-email`" name="email" type="email" autocomplete="email" />
        </div>

        <div v-if="variant.id === 'light'" class="date-fields" role="group" aria-label="Date of birth">
          <div v-for="part in PARTS" :key="part" class="demo-field">
            <label :for="`light-${part}`">{{ part }}</label>
            <input :id="`light-${part}`" :name="`bday-${part}`" inputmode="numeric" :autocomplete="`bday-${part}`" />
          </div>
        </div>
        <spike-shadow-date v-else-if="variant.id === 'shadow'" />
        <tes-date v-else label="Date of birth" name="birth" autocomplete="bday" />

        <div class="demo-actions"><button type="submit">Submit</button></div>
        <p role="status">{{ messages[variant.id] }}</p>
      </form>
    </section>
    <iframe name="spike-sink" title="Response of the test form" hidden></iframe>
  </div>
</template>

<script setup lang="ts">
import { onMounted, reactive } from 'vue'

const PARTS = ['day', 'month', 'year'] as const
const VARIANTS = [
  { id: 'light', title: 'A. Normal page fields' },
  { id: 'shadow', title: 'B. Fields in a plain shadow root' },
  { id: 'component', title: 'C. tes-date' },
] as const

type VariantId = (typeof VARIANTS)[number]['id']

const messages = reactive<Record<VariantId, string>>({ light: '', shadow: '', component: '' })

function reportSubmission(id: VariantId): void {
  messages[id] = 'Submitted. Reload the page and try to fill the form.'
}

function showValues(id: VariantId, event: Event): void {
  const field = event.composedPath()[0] as HTMLInputElement
  const token = field.autocomplete || field.getAttribute('autocomplete')
  const source = event instanceof InputEvent && event.inputType ? 'typed' : 'filled by the browser'
  messages[id] = `Last change: ${token} = "${field.value}" (${source})`
}

onMounted(() => {
  if (customElements.get('spike-shadow-date')) return
  customElements.define(
    'spike-shadow-date',
    class extends HTMLElement {
      constructor() {
        super()
        this.attachShadow({ mode: 'open' }).innerHTML = `
          <style>div { display: flex; gap: 0.5rem } label { display: grid } input { inline-size: 5ch; min-block-size: 2.75rem; font-size: 16px }</style>
          <div role="group" aria-label="Date of birth">${PARTS.map(
            (part) => `<label>${part}<input name="bday-${part}" inputmode="numeric" autocomplete="bday-${part}"></label>`,
          ).join('')}</div>`
      }
    },
  )
})
</script>

<style scoped>
.date-fields {
  display: flex;
  gap: 0.5rem;
}

.date-fields .demo-field {
  inline-size: 5rem;
}

.date-fields input {
  inline-size: 100%;
}
</style>
