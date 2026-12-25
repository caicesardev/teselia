<template>
  <div ref="field" class="field" part="field" @focusout="revealErrorsOnLeaving">
    <label id="label" class="label" part="label" for="input">{{ label }}</label>

    <div class="control">
      <input
        id="input"
        ref="input"
        role="combobox"
        part="input"
        :value="text"
        autocomplete="off"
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
        :aria-required="required ? 'true' : undefined"
        @focus="selectTextSoTypingReplacesIt"
        @mousedown="focusWithoutPlacingCaret"
        @click="openFromPointer"
        @keydown="handleKeydown"
        @input.stop="updateFromInput"
        @change.stop
        @blur="leave"
      />
      <span class="toggle" aria-hidden="true" @click="toggleFromChevron">
        <svg class="chevron" viewBox="0 0 16 16" focusable="false">
          <path d="M4 6l4 4 4-4" />
        </svg>
      </span>
    </div>

    <p v-if="hint" id="hint" class="hint" part="hint">{{ hint }}</p>
    <p id="error" class="error" part="error" aria-live="polite">{{ visibleMessage }}</p>

    <template v-if="chosen.length > 0">
      <p id="chosen-count" class="chosen-count" part="chosen-count">{{ countText }}</p>
      <ul ref="chosenList" class="chosen-list" part="chosen-list" role="list" aria-labelledby="label chosen-count">
        <li v-for="(option, index) in chosen" :key="option.value">
          <span v-if="readonly" class="chosen-option" part="chosen-option">{{ option.label }}</span>
          <button
            v-else
            class="chosen-option"
            part="chosen-option"
            type="button"
            :aria-label="textRemove.replaceAll('{option}', () => option.label)"
            :disabled="state.disabledByForm"
            @click="removeAndKeepFocus(option, index)"
          >
            <span class="chosen-label">{{ option.label }}</span>
            <svg class="cross" viewBox="0 0 16 16" aria-hidden="true" focusable="false">
              <path d="M4 4l8 8M12 4l-8 8" />
            </svg>
          </button>
        </li>
      </ul>
    </template>

    <div ref="popup" popover="manual" part="popup">
      <div id="listbox" role="listbox" aria-multiselectable="true" aria-labelledby="label" :hidden="!hasOptions" part="listbox">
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
              :aria-selected="isChosen(option) ? 'true' : 'false'"
              :aria-disabled="option.disabled ? 'true' : undefined"
              :part="isChosen(option) ? 'option option-selected' : 'option'"
              :class="{ highlighted: option.key === highlightedKey }"
              @click="toggleKey(option.key)"
            >
              <span class="checkbox" part="checkbox" aria-hidden="true">
                <svg v-if="isChosen(option)" class="check" viewBox="0 0 16 16" focusable="false">
                  <path d="M3 8.5l3.5 3.5L13 5" />
                </svg>
              </span>
              <span class="option-label">{{ option.label }}</span>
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
import { type ListOption, useAnnouncer, useCustomStates, useImplicitSubmission, useLocale } from '@teselia/shared'
import { computed, useHost, useTemplateRef, watchEffect } from 'vue'
import { useChosenOptions } from './composables/use-chosen-options'
import { useMaxOptions } from './composables/use-max-options'
import { useMultiselectCombobox } from './composables/use-multiselect-combobox'
import { usePublicEvents } from './composables/use-public-events'
import { useValidation } from './composables/use-validation'
import { serializeState } from './core/saved-state'
import type { TesMultiselectElement } from './element'
import { TES_MULTISELECT_DEFAULTS, type TesMultiselectProps } from './props'

defineOptions({ inheritAttrs: false })

const props = withDefaults(defineProps<TesMultiselectProps>(), TES_MULTISELECT_DEFAULTS)

const host = useHost() as TesMultiselectElement
const { state, internals } = host
const field = useTemplateRef<HTMLElement>('field')
const input = useTemplateRef<HTMLInputElement>('input')
const popup = useTemplateRef<HTMLElement>('popup')
const chosenList = useTemplateRef<HTMLUListElement>('chosenList')

if (import.meta.env.DEV && !props.label) {
  console.warn('[tes-multiselect] The `label` attribute is required for an accessible name.')
}

const announcer = useAnnouncer()
const { announcement } = announcer
const maxOptions = useMaxOptions(props)

const { chosen, countText, isChosen, add, remove, toggle } = useChosenOptions({
  props,
  host,
  announcer,
  maxOptions,
  announceValueChange: usePublicEvents(host),
})

const {
  text,
  sections,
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
  toggleKey,
  leave,
} = useMultiselectCombobox({
  props,
  host,
  locale: useLocale(host),
  announcer,
  input,
  popup,
  add,
  toggle,
  submitOwnerForm: useImplicitSubmission(internals),
})
const { visibleMessage, revealErrorsIfEdited } = useValidation({ props, host, input, maxOptions })

const describedBy = computed(
  () =>
    [chosen.value.length > 0 && 'chosen-count', props.hint && 'hint', visibleMessage.value && 'error']
      .filter(Boolean)
      .join(' ') || undefined,
)

function removeAndKeepFocus(option: ListOption, index: number): void {
  const buttons = chosenList.value?.querySelectorAll('button') ?? []
  const closest = buttons[index + 1] ?? buttons[index - 1] ?? input.value
  closest?.focus()
  remove(option)
}

function revealErrorsOnLeaving(event: FocusEvent): void {
  if (!field.value?.contains(event.relatedTarget as Node | null)) revealErrorsIfEdited()
}

function formDataWith(name: string): FormData {
  const data = new FormData()
  for (const value of host.value) data.append(name, value)
  return data
}

watchEffect(
  () => {
    const hasEntries = state.name !== '' && host.value.length > 0
    internals.setFormValue(
      hasEntries ? formDataWith(state.name) : null,
      serializeState({ values: host.chosenValues, unknownText: state.unknownText }),
    )
  },
  { flush: 'sync' },
)

useCustomStates(internals, () => ({
  open: isOpen.value,
  invalid: visibleMessage.value !== '',
  empty: chosen.value.length === 0,
}))
</script>

<style src="@teselia/shared/base.css"></style>
<style src="@teselia/shared/combobox.css"></style>
<style src="./tes-multiselect.css"></style>
