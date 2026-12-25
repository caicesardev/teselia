import { type Announcer, findOption, useCombobox, useOptionSearch } from '@teselia/shared'
import { type ComputedRef, type Ref, computed, ref, watch } from 'vue'
import { type Choice, NO_CHOICE, choiceFromAutofill, choiceFromText } from '../core/choice'
import type { TesSelectElement } from '../element'
import type { ResolvedTesSelectProps } from '../props'

interface SelectComboboxOptions {
  props: ResolvedTesSelectProps
  host: TesSelectElement
  locale: ComputedRef<string>
  announcer: Announcer
  input: Readonly<Ref<HTMLInputElement | null>>
  popup: Readonly<Ref<HTMLElement | null>>
  announceValueChange: (change: () => void) => void
  submitOwnerForm: () => void
}

export function useSelectCombobox(options: SelectComboboxOptions) {
  const { props, host, locale, announcer, input, popup, announceValueChange, submitOwnerForm } = options
  const { state } = host

  const list = useCombobox<string>({
    host,
    input,
    popup,
    announcer,
    visibleKeys: (): string[] => availableOptions.value.map((option) => option.key),
    selectedKey: () => selected.value?.key ?? null,
    selectedText: () => selected.value?.label ?? '',
    resultsMessage: (): string => describeResults(props),
    isReadonly: () => props.readonly,
    isDisabled: () => state.disabledByForm,
    choose: chooseKey,
    textToKeep: () => unknownText(),
  })
  const { query, isOpen, highlightedKey } = list
  const highlightWasMoved = ref(false)

  const selected = computed(() => {
    const { choice } = host
    return 'value' in choice ? findOption(state.options, choice.value) : undefined
  })
  const { sections, availableOptions, hasOptions, findAvailable, intendedOption, describeResults } = useOptionSearch({
    options: () => state.options,
    query: () => query.value,
    locale,
  })

  function chooseKey(key: string): void {
    const option = findAvailable(key)
    if (option) choose({ value: option.value })
  }

  function choose(choice: Choice): void {
    announceValueChange(() => {
      state.choice = choice
      state.customError = ''
    })
  }

  function handleKeydown(event: KeyboardEvent): void {
    if (event.isComposing) return

    const wasOpen = isOpen.value
    if (event.key === 'Tab' && highlightWasMoved.value && highlightedKey.value) chooseKey(highlightedKey.value)
    if (event.key === 'Enter') handleEnter(event)
    else list.handleKeydown(event)

    if (event.key === 'Escape' && !wasOpen && unknownText()) discardUnknownText()
    if (event.key.startsWith('Arrow') && wasOpen && !event.altKey) highlightWasMoved.value = true
  }

  function handleEnter(event: KeyboardEvent): void {
    if (!isOpen.value) {
      submitOwnerForm()
      return
    }
    event.preventDefault()
    const key = highlightedKey.value ?? intendedOption()?.key
    if (key) chooseKey(key)
  }

  function updateFromInput(event: Event): void {
    state.edited = true
    state.customError = ''
    const text = (event.target as HTMLInputElement).value
    if (isFilledByBrowser(event as InputEvent)) {
      const choice = choiceFromAutofill(text, state.options, locale.value)
      if ('value' in choice || !hasFocus()) {
        choose(choice)
        showTextInInput()
        if (!hasFocus()) state.errorsVisible = true
        return
      }
    }
    list.searchTypedText(event)
  }

  function isFilledByBrowser({ inputType }: InputEvent): boolean {
    return !hasFocus() || !inputType || inputType === 'insertReplacementText'
  }

  function hasFocus(): boolean {
    return host.shadowRoot?.activeElement === input.value
  }

  function leave(): void {
    if (isOpen.value && query.value !== null) {
      state.edited = true
      choose(choiceFromText(query.value, state.options, locale.value))
    }
    if (isOpen.value) list.close()
    announcer.clear()
  }

  function showTextInInput(): void {
    if (input.value) input.value.value = list.text.value
  }

  function discardUnknownText(): void {
    if (!props.readonly) choose(NO_CHOICE)
  }

  function unknownText(): string | null {
    const { choice } = host
    return 'unknownText' in choice ? choice.unknownText : null
  }

  watch(() => state.choice, list.closeAndRestoreSelection, { flush: 'sync', immediate: true })
  watch(isOpen, () => (highlightWasMoved.value = false))

  return {
    ...list,
    sections,
    selected,
    hasOptions,
    handleKeydown,
    updateFromInput,
    chooseKey,
    leave,
  }
}
