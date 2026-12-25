import { type Announcer, useCombobox } from '@teselia/shared'
import { type ComputedRef, type Ref, computed, ref, watch } from 'vue'
import { type Choice, NO_CHOICE, choiceFromAutofill, choiceFromText, findOptionByFullName } from '../core/choice'
import { type SelectOption, findOption, splitIntoSections } from '../core/options'
import { searchSections, toSearchable } from '../core/search'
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
    resultsMessage: (): string => resultsMessage(),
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
  const allSections = computed(() => splitIntoSections(state.options))
  const searchables = computed(
    () => new Map(state.options.map((option) => [option, toSearchable(option, locale.value)] as const)),
  )
  const sections = computed(() =>
    query.value ? searchSections(allSections.value, searchables.value, query.value, locale.value) : allSections.value,
  )
  const availableOptions = computed(() =>
    sections.value.flatMap((section) => section.options).filter((option) => !option.disabled),
  )
  const hasOptions = computed(() => sections.value.length > 0)

  function resultsMessage(): string {
    const [first, ...others] = availableOptions.value
    if (!first) return props.textNoResults
    if (others.length === 0) return props.textResult.replaceAll('{option}', () => first.label)
    return props.textResults.replaceAll('{count}', String(availableOptions.value.length))
  }

  function chooseKey(key: string): void {
    const option = availableOptions.value.find((candidate) => candidate.key === key)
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

  function intendedOption(): SelectOption | undefined {
    if (!query.value) return undefined
    const onlyResult = availableOptions.value.length === 1 ? availableOptions.value[0] : undefined
    return onlyResult ?? findOptionByFullName(query.value, state.options, locale.value)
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
