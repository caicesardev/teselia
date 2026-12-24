<template>
  <div class="field" part="field">
    <span id="label" class="label" part="label">{{ label }}</span>

    <div
      class="group"
      part="group"
      role="group"
      aria-labelledby="label"
      :aria-describedby="describedBy"
      @focusin="enterGroup"
      @focusout="leaveGroup"
      @keydown.enter="submitOnEnter"
    >
      <div v-for="field in fields" :key="field.name" class="segment" :part="`segment ${field.name}`">
        <label :for="field.name" part="segment-label">{{ field.label }}</label>
        <input
          :id="field.name"
          ref="inputs"
          :class="field.name"
          :part="`input ${field.name}`"
          type="text"
          inputmode="numeric"
          :value="state.texts[field.name]"
          :name="field.autofill"
          :autocomplete="field.autofill ?? 'off'"
          autocorrect="off"
          spellcheck="false"
          :disabled="state.disabledByForm"
          :readonly="readonly"
          :required="required"
          :aria-invalid="markedFields.has(field.name) ? 'true' : undefined"
          @input.stop="updateFromUserInput(field.name, $event)"
          @change.stop
          @compositionend="finishComposition(field.name, $event)"
          @paste="fillFromPastedDate"
        />
      </div>
    </div>

    <p v-if="hint" id="hint" class="hint" part="hint">{{ hint }}</p>
    <p id="error" class="error" part="error" aria-live="polite">{{ visibleMessage }}</p>

    <div role="status" class="visually-hidden">{{ announcement }}</div>
  </div>
</template>

<script setup lang="ts">
import { useAnnouncer, useCustomStates, useImplicitSubmission, useLocale } from '@teselia/shared'
import { computed, useHost, useTemplateRef, watchEffect } from 'vue'
import { useDateFields } from './composables/use-date-fields'
import { useDateInput } from './composables/use-date-input'
import { usePublicEvents } from './composables/use-public-events'
import { useValidation } from './composables/use-validation'
import type { FieldName } from './core/date-fields'
import { isEmpty, serializeTexts } from './core/date-texts'
import type { TesDateElement } from './element'
import { TES_DATE_DEFAULTS, type TesDateProps } from './props'

defineOptions({ inheritAttrs: false })

const props = withDefaults(defineProps<TesDateProps>(), TES_DATE_DEFAULTS)

const host = useHost() as TesDateElement
const { state, internals } = host
const inputs = useTemplateRef<HTMLInputElement[]>('inputs')

if (import.meta.env.DEV && !props.label) {
  console.warn('[tes-date] The `label` attribute is required for an accessible name.')
}

const locale = useLocale(host)
const announcer = useAnnouncer()
const { announcement } = announcer

const { order, fields, nameInSentence } = useDateFields(props, locale)

const { announceUserEdit, rememberValue, commitChange } = usePublicEvents(host)

const { updateFromUserInput, finishComposition, fillFromPastedDate } = useDateInput({
  props,
  state,
  order,
  locale,
  announcer,
  announceUserEdit,
})

const { visibleMessage, markedFields, revealErrorsIfEdited } = useValidation({
  props,
  host,
  order,
  locale,
  nameInSentence,
  inputOf,
})

const submitOwnerForm = useImplicitSubmission(internals)

const describedBy = computed(
  () => [props.hint && 'hint', visibleMessage.value && 'error'].filter(Boolean).join(' ') || undefined,
)

function inputOf(field: FieldName): HTMLInputElement | undefined {
  return inputs.value?.find((input) => input.id === field)
}

function staysInGroup(event: FocusEvent): boolean {
  return (event.currentTarget as HTMLElement).contains(event.relatedTarget as Node | null)
}

function enterGroup(event: FocusEvent): void {
  if (!staysInGroup(event)) rememberValue()
}

function leaveGroup(event: FocusEvent): void {
  if (staysInGroup(event)) return
  revealErrorsIfEdited()
  commitChange()
}

function submitOnEnter(event: KeyboardEvent): void {
  if (event.isComposing) return
  commitChange()
  submitOwnerForm()
}

watchEffect(() => internals.setFormValue(host.value, serializeTexts(state.texts)), { flush: 'sync' })

useCustomStates(internals, () => ({
  invalid: visibleMessage.value !== '',
  complete: host.complete,
  empty: isEmpty(state.texts),
}))
</script>

<style src="@teselia/shared/base.css"></style>
<style src="./tes-date.css"></style>
