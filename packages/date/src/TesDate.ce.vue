<template>
  <div class="field" part="field">
    <span id="label" class="label" part="label">{{ label }}</span>

    <div class="group" part="group" role="group" aria-labelledby="label">
      <div v-for="field in fields" :key="field.name" class="segment" :part="`segment ${field.name}`">
        <label :for="field.name" part="segment-label">{{ field.label }}</label>
        <input
          :id="field.name"
          :class="field.name"
          :part="`input ${field.name}`"
          type="text"
          inputmode="numeric"
          :name="field.autofill"
          :autocomplete="field.autofill ?? 'off'"
          autocorrect="off"
          spellcheck="false"
        />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useLocale } from '@teselia/shared'
import { useHost } from 'vue'
import { useDateFields } from './composables/use-date-fields'
import type { TesDateElement } from './element'
import type { TesDateProps } from './props'

defineOptions({ inheritAttrs: false })

const props = defineProps<TesDateProps>()

const host = useHost() as TesDateElement

if (import.meta.env.DEV && !props.label) {
  console.warn('[tes-date] The `label` attribute is required for an accessible name.')
}

const locale = useLocale(host)
const fields = useDateFields(props, locale)
</script>

<style src="@teselia/shared/base.css"></style>
<style src="./tes-date.css"></style>
