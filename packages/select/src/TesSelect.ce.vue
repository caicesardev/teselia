<template>
  <div class="field" part="field">
    <label id="label" class="label" part="label" for="input">{{ label }}</label>

    <div class="control">
      <input
        id="input"
        ref="input"
        role="combobox"
        part="input"
        :value="text"
        :autocomplete="autocomplete"
        autocapitalize="off"
        autocorrect="off"
        spellcheck="false"
        aria-autocomplete="list"
        aria-controls="listbox"
        :aria-expanded="isOpen && hasOptions ? 'true' : 'false'"
        :aria-activedescendant="highlightedOptionId"
        :aria-describedby="describedBy"
        :aria-invalid="visibleMessage ? 'true' : undefined"
        :disabled="state.disabledByForm"
        :readonly="readonly"
        :required="required"
        @focus="selectTextSoTypingReplacesIt"
        @mousedown="focusWithoutPlacingCaret"
        @click="openFromPointer"
        @keydown="handleKeydown"
        @input.stop="updateFromInput"
        @change.stop
        @blur="leaveField"
      />
      <span class="toggle" aria-hidden="true" @click="toggleFromChevron">
        <svg class="chevron" viewBox="0 0 16 16" focusable="false">
          <path d="M4 6l4 4 4-4" />
        </svg>
      </span>
    </div>

    <p v-if="hint" id="hint" class="hint" part="hint">{{ hint }}</p>
    <p id="error" class="error" part="error" aria-live="polite">{{ visibleMessage }}</p>

    <div ref="popup" popover="manual" part="popup">
      <div id="listbox" role="listbox" aria-labelledby="label" :hidden="!hasOptions" part="listbox">
        <template v-if="isOpen">
          <div
            v-for="section in sections"
            :key="section.key"
            :role="section.group ? 'group' : 'none'"
            :aria-labelledby="section.group ? `group-${section.key}` : undefined"
            :class="{ group: section.group }"
          >
            <div v-if="section.group" :id="`group-${section.key}`" role="presentation" class="group-label" part="group-label">
              {{ section.group.label }}
            </div>
            <div
              v-for="option in section.options"
              :id="optionId(option.key)"
              :key="option.key"
              role="option"
              :aria-selected="option === selected ? 'true' : 'false'"
              :aria-disabled="option.disabled ? 'true' : undefined"
              :part="option === selected ? 'option option-selected' : 'option'"
              :class="{ highlighted: option.key === highlightedKey }"
              @click="chooseKey(option.key)"
            >
              <span class="option-label">{{ option.label }}</span>
              <svg v-if="option === selected" class="check" viewBox="0 0 16 16" aria-hidden="true" focusable="false">
                <path d="M3 8.5l3.5 3.5L13 5" />
              </svg>
            </div>
          </div>
        </template>
      </div>
      <p v-if="!hasOptions" class="no-results" part="no-results">{{ textNoResults }}</p>
    </div>

    <div role="status" class="visually-hidden">{{ announcement }}</div>
  </div>
</template>

<script setup lang="ts">
import { useAnnouncer, useCustomStates, useImplicitSubmission, useLocale } from '@teselia/shared'
import { computed, useHost, useTemplateRef, watchEffect } from 'vue'
import { usePublicEvents } from './composables/use-public-events'
import { useSelectCombobox } from './composables/use-select-combobox'
import { useValidation } from './composables/use-validation'
import { serializeChoice } from './core/choice'
import type { TesSelectElement } from './element'
import { TES_SELECT_DEFAULTS, type TesSelectProps } from './props'

defineOptions({ inheritAttrs: false })

const props = withDefaults(defineProps<TesSelectProps>(), TES_SELECT_DEFAULTS)

const host = useHost() as TesSelectElement
const { state, internals } = host
const input = useTemplateRef<HTMLInputElement>('input')
const popup = useTemplateRef<HTMLElement>('popup')

if (import.meta.env.DEV && !props.label) {
  console.warn('[tes-select] The `label` attribute is required for an accessible name.')
}

const announcer = useAnnouncer()
const { announcement } = announcer

const {
  text,
  sections,
  selected,
  isOpen,
  hasOptions,
  highlightedKey,
  highlightedOptionId,
  optionId,
  selectTextSoTypingReplacesIt,
  focusWithoutPlacingCaret,
  openFromPointer,
  toggleFromChevron,
  handleKeydown,
  updateFromInput,
  chooseKey,
  leave,
} = useSelectCombobox({
  props,
  host,
  locale: useLocale(host),
  announcer,
  input,
  popup,
  announceValueChange: usePublicEvents(host),
  submitOwnerForm: useImplicitSubmission(internals),
})
const { visibleMessage, revealErrorsIfEdited } = useValidation({ props, host, input })

const describedBy = computed(
  () => [props.hint && 'hint', visibleMessage.value && 'error'].filter(Boolean).join(' ') || undefined,
)

function leaveField(): void {
  leave()
  revealErrorsIfEdited()
}

watchEffect(() => internals.setFormValue(host.value, serializeChoice(host.choice)), { flush: 'sync' })

useCustomStates(internals, () => ({
  open: isOpen.value,
  invalid: visibleMessage.value !== '',
  empty: text.value === '',
}))
</script>

<style src="@teselia/shared/base.css"></style>
<style src="@teselia/shared/combobox.css"></style>
<style src="./tes-select.css"></style>
