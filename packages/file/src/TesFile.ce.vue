<template>
  <div
    class="field"
    part="field"
    role="group"
    aria-labelledby="label"
    @dragenter="enter"
    @dragover="over"
    @dragleave="leave"
    @drop="drop"
  >
    <span id="label" class="label" part="label">{{ label }}</span>

    <div class="area" :class="{ dragging }" part="area">
      <button
        id="choose"
        ref="choose"
        class="choose"
        part="button"
        type="button"
        aria-labelledby="choose label"
        :aria-describedby="describedBy"
        :disabled="state.disabledByForm"
        @click="openPicker"
      >
        {{ state.files.length > 0 ? texts.textChooseMore : texts.textChoose }}
      </button>
      <span class="drop-text" part="drop-text">{{ texts.textDrop }}</span>
      <input
        ref="picker"
        type="file"
        hidden
        :accept="accept"
        :multiple="multiple"
        @click.stop
        @input.stop
        @cancel.stop
        @change.stop="addChosenFiles"
      />
    </div>

    <span v-if="required" id="is-required" hidden>{{ textIsRequired }}</span>
    <p v-if="hint" id="hint" class="hint" part="hint">{{ hint }}</p>
    <p id="error" class="error" part="error" aria-live="polite">{{ visibleMessage }}</p>
    <div v-if="state.notices.length > 0" class="notice" part="notice">
      <p v-for="notice in state.notices" :key="notice">{{ notice }}</p>
    </div>

    <ul v-if="state.files.length > 0" ref="list" class="list" part="list" role="list">
      <li
        v-for="(file, index) in state.files"
        :key="idOf(file)"
        class="file"
        :class="{ 'file-invalid': fileErrors[index] }"
        part="file"
      >
        <span class="file-description">
          <bdi class="file-name" part="file-name">{{ file.name }}</bdi>
          <span class="file-size" part="file-size">{{ formatFileSize(file.size, locale) }}</span>
        </span>
        <button
          class="remove"
          part="remove"
          type="button"
          :aria-label="textRemoveFile.replaceAll('{file}', () => file.name)"
          :aria-describedby="fileErrors[index] ? errorIdOf(file) : undefined"
          :disabled="state.disabledByForm"
          @click="removeAndKeepFocus(file, index)"
        >
          {{ textRemove }}
        </button>
        <p
          v-if="fileErrors[index] && !fieldMessageIsTheFileError"
          :id="errorIdOf(file)"
          class="error file-error"
          part="file-error"
        >
          {{ fileErrors[index] }}
        </p>
      </li>
    </ul>

    <div role="status" class="visually-hidden">{{ announcement }}</div>
  </div>
</template>

<script setup lang="ts">
import { useAnnouncer, useCustomStates, useLocale } from '@teselia/shared'
import { computed, nextTick, useHost, useTemplateRef, watchEffect } from 'vue'
import { useFileDrop } from './composables/use-file-drop'
import { useFileList } from './composables/use-file-list'
import { useLimits } from './composables/use-limits'
import { usePublicEvents } from './composables/use-public-events'
import { useValidation } from './composables/use-validation'
import { formatFileSize } from './core/file-size'
import type { TesFileElement } from './element'
import { TES_FILE_DEFAULTS, TEXT_DEFAULTS_FOR_MULTIPLE, TEXT_DEFAULTS_FOR_ONE_FILE, type TesFileProps } from './props'

defineOptions({ inheritAttrs: false })

const props = withDefaults(defineProps<TesFileProps>(), TES_FILE_DEFAULTS)

const host = useHost() as TesFileElement
const { state, internals } = host
const chooseButton = useTemplateRef<HTMLButtonElement>('choose')
const picker = useTemplateRef<HTMLInputElement>('picker')
const list = useTemplateRef<HTMLUListElement>('list')

if (import.meta.env.DEV && !props.label) {
  console.warn('[tes-file] The `label` attribute is required for an accessible name.')
}

const texts = computed(() => {
  const defaults = props.multiple ? TEXT_DEFAULTS_FOR_MULTIPLE : TEXT_DEFAULTS_FOR_ONE_FILE
  return {
    textChoose: props.textChoose ?? defaults.textChoose,
    textChooseMore: props.textChooseMore ?? defaults.textChooseMore,
    textDrop: props.textDrop ?? defaults.textDrop,
    textRequired: props.textRequired ?? defaults.textRequired,
  }
})

const locale = useLocale(host)
const announcer = useAnnouncer()
const { announcement } = announcer

const { add, remove } = useFileList({ props, state, locale, announcer, announceUserEdit: usePublicEvents(host) })

const { dragging, enter, over, leave, drop } = useFileDrop({
  isDisabled: () => state.disabledByForm,
  addDropped: (files, includesFolders) => add(files, includesFolders ? [props.textFolder] : []),
})

const { visibleMessage, fileErrors, fieldMessageIsTheFileError } = useValidation({
  props,
  host,
  locale,
  limits: useLimits(props),
  textRequired: () => texts.value.textRequired,
  chooseButton,
})

const describedBy = computed(
  () =>
    [props.required && 'is-required', props.hint && 'hint', visibleMessage.value && 'error']
      .filter(Boolean)
      .join(' ') || undefined,
)

const ids = new WeakMap<File, number>()
let lastId = 0

function idOf(file: File): number {
  const id = ids.get(file) ?? ++lastId
  ids.set(file, id)
  return id
}

function errorIdOf(file: File): string {
  return fieldMessageIsTheFileError.value ? 'error' : `file-error-${idOf(file)}`
}

function openPicker(): void {
  picker.value?.click()
}

function addChosenFiles(event: Event): void {
  const input = event.target as HTMLInputElement
  const chosen = [...(input.files ?? [])]
  input.value = ''
  if (chosen.length > 0) add(chosen)
}

async function removeAndKeepFocus(file: File, index: number): Promise<void> {
  remove(file)
  await nextTick()
  const removeButtons = list.value?.querySelectorAll<HTMLButtonElement>('.remove') ?? []
  const closestButton = removeButtons[index] ?? removeButtons[index - 1] ?? chooseButton.value
  closestButton?.focus()
}

function formDataWith(name: string): FormData {
  const data = new FormData()
  for (const file of state.files) data.append(name, file)
  return data
}

watchEffect(
  () => {
    const hasEntries = state.name !== '' && state.files.length > 0
    internals.setFormValue(hasEntries ? formDataWith(state.name) : null, formDataWith('file'))
  },
  { flush: 'sync' },
)

useCustomStates(internals, () => ({
  invalid: visibleMessage.value !== '',
  empty: state.files.length === 0,
  dragging: dragging.value,
}))
</script>

<style src="@teselia/shared/base.css"></style>
<style src="./tes-file.css"></style>
