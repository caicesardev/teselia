import { type Announcer, type ListOption, findOptionByFullName, useCombobox, useOptionSearch } from '@teselia/shared'
import { type ComputedRef, type Ref, computed, ref, watch } from 'vue'
import type { TesMultiselectElement } from '../element'
import type { ResolvedTesMultiselectProps } from '../props'

interface MultiselectComboboxOptions {
  props: ResolvedTesMultiselectProps
  host: TesMultiselectElement
  locale: ComputedRef<string>
  announcer: Announcer
  input: Readonly<Ref<HTMLInputElement | null>>
  popup: Readonly<Ref<HTMLElement | null>>
  add: (option: ListOption) => void
  toggle: (option: ListOption) => void
  submitOwnerForm: () => void
}

export function useMultiselectCombobox(options: MultiselectComboboxOptions) {
  const { props, host, locale, announcer, input, popup, add, toggle, submitOwnerForm } = options
  const { state } = host

  const list = useCombobox<string>({
    host,
    input,
    popup,
    announcer,
    visibleKeys: (): string[] => availableOptions.value.map((option) => option.key),
    selectedKey: () => null,
    selectedText: () => '',
    resultsMessage: (): string => describeResults(props),
    isReadonly: () => props.readonly,
    isDisabled: () => state.disabledByForm,
    choose: toggleKey,
    textToKeep: () => state.unknownText || null,
  })
  const { query, isOpen, highlightedKey } = list
  const lastSearch = ref('')
  const shownSearch = computed(() => query.value ?? lastSearch.value)

  const { sections, availableOptions, hasOptions, findAvailable, intendedOption, describeResults } = useOptionSearch({
    options: () => state.options,
    query: () => shownSearch.value,
    locale,
  })

  function toggleKey(key: string): void {
    const option = findAvailable(key)
    if (!option) return
    finishSearchKeepingResults()
    highlightedKey.value = key
    toggle(option)
  }

  function finishSearchKeepingResults(): void {
    lastSearch.value = shownSearch.value
    state.unknownText = ''
    query.value = null
  }

  function handleKeydown(event: KeyboardEvent): void {
    if (event.isComposing) return
    if (event.key === 'Enter') {
      handleEnter(event)
      return
    }
    if (isDeletingNothing(event)) {
      lastSearch.value = ''
      return
    }

    const wasOpen = isOpen.value
    list.handleKeydown(event)
    if (event.key === 'Escape' && !wasOpen && !props.readonly) state.unknownText = ''
  }

  function isDeletingNothing(event: KeyboardEvent): boolean {
    return ['Backspace', 'Delete'].includes(event.key) && list.text.value === ''
  }

  function handleEnter(event: KeyboardEvent): void {
    if (!isOpen.value) {
      submitOwnerForm()
      return
    }
    event.preventDefault()
    if (highlightedKey.value) toggleKey(highlightedKey.value)
    else if (query.value) addSearchedOption()
  }

  function addSearchedOption(): void {
    const option = intendedOption()
    if (!option) return
    finishSearchKeepingResults()
    add(option)
  }

  function updateFromInput(event: Event): void {
    state.edited = true
    state.customError = ''
    list.searchTypedText(event)
    if (host.shadowRoot?.activeElement !== input.value) leave()
  }

  function leave(): void {
    announcer.clear()
    if (query.value !== null && query.value !== state.unknownText) resolveText(query.value)
    list.close()
  }

  function resolveText(text: string): void {
    const option = findOptionByFullName(text, state.options, locale.value)
    state.unknownText = option || !text.trim() ? '' : text
    query.value = state.unknownText || null
    if (option) add(option)
  }

  watch(
    () => state.unknownText,
    (text) => (query.value = text || null),
    { flush: 'sync', immediate: true },
  )
  watch(isOpen, () => (lastSearch.value = ''))

  return { ...list, sections, hasOptions, handleKeydown, updateFromInput, toggleKey, leave }
}
