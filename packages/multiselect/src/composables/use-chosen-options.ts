import type { Announcer, ListOption } from '@teselia/shared'
import { type ComputedRef, computed, nextTick } from 'vue'
import type { TesMultiselectElement } from '../element'
import type { ResolvedTesMultiselectProps } from '../props'

interface ChosenOptionsOptions {
  props: ResolvedTesMultiselectProps
  host: TesMultiselectElement
  announcer: Announcer
  maxOptions: ComputedRef<number | null>
  announceValueChange: () => void
}

const SENTENCE_SEPARATOR = '. '

export function useChosenOptions(options: ChosenOptionsOptions) {
  const { props, host, announcer, maxOptions, announceValueChange } = options
  const { state } = host

  const chosen = computed(() => host.chosenOptions)
  const chosenValues = computed(() => new Set(chosen.value.map((option) => option.value)))
  const countText = computed(() => {
    const template = maxOptions.value === null ? props.textChosen : props.textChosenMax
    return template.replaceAll('{count}', String(chosen.value.length)).replaceAll('{max}', String(maxOptions.value))
  })

  function isChosen(option: ListOption): boolean {
    return chosenValues.value.has(option.value)
  }

  function add(option: ListOption): void {
    if (isChosen(option)) {
      announce(props.textAlreadyChosen, option)
      return
    }
    replaceValues([...host.chosenValues, option.value])
    announce(`${props.textAdded}${SENTENCE_SEPARATOR}${countText.value}`, option)
  }

  function remove(option: ListOption): void {
    replaceValues(host.chosenValues.filter((value) => value !== option.value))
    announce(`${props.textRemoved}${SENTENCE_SEPARATOR}${countText.value}`, option)
  }

  function toggle(option: ListOption): void {
    if (isChosen(option)) remove(option)
    else add(option)
  }

  function replaceValues(values: readonly string[]): void {
    state.values = values
    state.customError = ''
    state.edited = true
    announceValueChange()
  }

  function announce(template: string, option: ListOption): void {
    void nextTick(() => announcer.announceNow(template.replaceAll('{option}', () => option.label)))
  }

  return { chosen, countText, isChosen, add, remove, toggle }
}
