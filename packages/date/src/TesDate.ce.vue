<template>
  <div class="field" part="field">
    <span id="label" class="label" part="label">{{ label }}</span>

    <div class="group" part="group" role="group" aria-labelledby="label">
      <div v-for="field in FIELDS" :key="field.name" class="segment" :part="`segment ${field.name}`">
        <label :for="field.name" part="segment-label">{{ field.label }}</label>
        <input
          :id="field.name"
          :class="field.name"
          :part="`input ${field.name}`"
          type="text"
          inputmode="numeric"
          :autocomplete="autocompleteOf(field.name)"
          autocorrect="off"
          spellcheck="false"
        />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { TesDateProps } from './props'

type FieldName = 'day' | 'month' | 'year'

defineOptions({ inheritAttrs: false })

const props = defineProps<TesDateProps>()

const FIELDS: ReadonlyArray<{ name: FieldName; label: string }> = [
  { name: 'day', label: 'Day' },
  { name: 'month', label: 'Month' },
  { name: 'year', label: 'Year' },
]

if (import.meta.env.DEV && !props.label) {
  console.warn('[tes-date] The `label` attribute is required for an accessible name.')
}

function autocompleteOf(name: FieldName): string {
  return props.autocomplete === 'bday' ? `bday-${name}` : 'off'
}
</script>

<style src="@teselia/shared/base.css"></style>
<style src="./tes-date.css"></style>
