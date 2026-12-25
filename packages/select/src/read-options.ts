import type { OptionGroup, SelectOption } from './core/options'

const keys = new WeakMap<Element, string>()
const elements = new WeakMap<SelectOption, HTMLOptionElement>()
let lastKey = 0

export const OBSERVED_OPTION_CHANGES: MutationObserverInit = {
  childList: true,
  subtree: true,
  characterData: true,
  attributes: true,
  attributeFilter: ['value', 'label', 'disabled', 'selected', 'data-keywords'],
}

export function readOptions(host: HTMLElement): SelectOption[] {
  return Array.from(host.querySelectorAll('option')).filter(hasValue).map(readOption)
}

export function elementOfOption(option: SelectOption | undefined): HTMLOptionElement | null {
  return option ? (elements.get(option) ?? null) : null
}

function hasValue(element: HTMLOptionElement): boolean {
  return element.value !== ''
}

function readOption(element: HTMLOptionElement): SelectOption {
  const group = element.closest('optgroup')
  const option: SelectOption = {
    key: keyOf(element),
    value: element.value,
    label: element.label.trim(),
    keywords: element.dataset.keywords ?? '',
    disabled: element.disabled || (group?.disabled ?? false),
    selectedByDefault: element.defaultSelected,
    group: group && readGroup(group),
  }
  elements.set(option, element)
  return option
}

function readGroup(element: HTMLOptGroupElement): OptionGroup {
  return { key: keyOf(element), label: element.label }
}

function keyOf(element: Element): string {
  const key = keys.get(element) ?? String(++lastKey)
  keys.set(element, key)
  return key
}
