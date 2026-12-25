import { type Ref, computed, nextTick, ref, watch } from 'vue'
import { type Direction, nextHighlight } from './highlight'
import type { Announcer } from './use-announcer'

export interface ComboboxOptions<Key extends string> {
  host: HTMLElement
  input: Readonly<Ref<HTMLInputElement | null>>
  popup: Readonly<Ref<HTMLElement | null>>
  announcer: Announcer
  visibleKeys: () => Key[]
  selectedKey: () => Key | null
  selectedText: () => string
  resultsMessage: () => string
  isReadonly: () => boolean
  isDisabled: () => boolean
  choose: (key: Key) => void
  textToKeep?: () => string | null
}

export function useCombobox<Key extends string>(options: ComboboxOptions<Key>) {
  const { host, input, popup, announcer, visibleKeys, selectedKey, isReadonly, isDisabled, choose } = options

  const query = ref<string | null>(null)
  const isOpen = ref(false)
  const highlightedKey = ref<Key | null>(null) as Ref<Key | null>

  const text = computed(() => query.value ?? options.selectedText())
  const highlightedOptionId = computed(() => (highlightedKey.value ? optionId(highlightedKey.value) : undefined))

  function optionId(key: Key): string {
    return `option-${key}`
  }

  function open(): void {
    isOpen.value = true
  }

  function close(): void {
    highlightedKey.value = null
    isOpen.value = false
  }

  function closeAndRestoreSelection(): void {
    query.value = options.textToKeep?.() ?? null
    close()
  }

  function moveHighlight(direction: Direction): void {
    const keys = visibleKeys()

    if (!isOpen.value) {
      open()
      const selected = selectedKey()
      highlightedKey.value = selected && keys.includes(selected) ? selected : nextHighlight(keys, null, direction)
    } else {
      highlightedKey.value = nextHighlight(keys, highlightedKey.value, direction)
    }

    void nextTick(scrollHighlightedOptionIntoView)
  }

  function scrollHighlightedOptionIntoView(): void {
    if (!highlightedOptionId.value) return
    host.shadowRoot?.getElementById(highlightedOptionId.value)?.scrollIntoView({ block: 'nearest' })
  }

  function selectTextSoTypingReplacesIt(event: FocusEvent): void {
    ;(event.target as HTMLInputElement).select()
  }

  function searchTypedText(event: Event): void {
    query.value = (event.target as HTMLInputElement).value
    highlightedKey.value = null
    open()
  }

  function startSearchFromEmptyText(event: KeyboardEvent): void {
    const target = event.target as HTMLInputElement
    target.value = ''
    if (event.key === 'Backspace' || event.key === 'Delete') {
      event.preventDefault()
      query.value = ''
      highlightedKey.value = null
      open()
    }
  }

  function handleKeydown(event: KeyboardEvent): void {
    if (isReadonly()) return
    if (query.value === null && editsText(event)) startSearchFromEmptyText(event)

    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault()
        if (event.altKey) open()
        else moveHighlight(1)
        break
      case 'ArrowUp':
        event.preventDefault()
        moveHighlight(-1)
        break
      case 'Enter':
        if (isOpen.value) {
          event.preventDefault()
          if (highlightedKey.value) choose(highlightedKey.value)
        }
        break
      case 'Escape':
        if (isOpen.value) event.stopPropagation()
        closeAndRestoreSelection()
        break
    }
  }

  function focusWithoutPlacingCaret(event: MouseEvent): void {
    const target = event.target as HTMLInputElement
    if (host.shadowRoot?.activeElement === target) return
    event.preventDefault()
    target.focus()
  }

  function openFromPointer(): void {
    if (isReadonly() || isOpen.value) return
    moveHighlight(1)
  }

  function toggleFromChevron(): void {
    if (isReadonly() || isDisabled()) return
    input.value?.focus()
    if (isOpen.value) closeAndRestoreSelection()
    else moveHighlight(1)
  }

  function syncPopover(shouldShow: boolean): void {
    const element = popup.value
    if (!element) return
    const isShown = element.matches(':popover-open')
    if (shouldShow && !isShown) element.showPopover()
    if (!shouldShow && isShown) element.hidePopover()
  }

  function announceResults(currentQuery: string | null): void {
    if (currentQuery === null || !isOpen.value) announcer.clear()
    else announcer.announceOnceTypingPauses(options.resultsMessage)
  }

  watch(isOpen, syncPopover)
  watch(query, announceResults)

  return {
    query,
    isOpen,
    text,
    highlightedKey,
    highlightedOptionId,
    optionId,
    close,
    closeAndRestoreSelection,
    selectTextSoTypingReplacesIt,
    focusWithoutPlacingCaret,
    openFromPointer,
    handleKeydown,
    searchTypedText,
    toggleFromChevron,
  }
}

function editsText(event: KeyboardEvent): boolean {
  const isPrintable = event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey
  return isPrintable || event.key === 'Backspace' || event.key === 'Delete'
}
