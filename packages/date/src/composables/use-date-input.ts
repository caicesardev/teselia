import type { Announcer } from '@teselia/shared'
import type { ComputedRef } from 'vue'
import type { FieldName } from '../core/date-fields'
import { type DateTexts, areSameTexts, dateOfTexts, normalizeDigits, textsOfDate } from '../core/date-texts'
import { formatLongDate } from '../core/localized-text'
import { parsePastedDate } from '../core/pasted-date'
import type { TesDateState } from '../element'
import type { ResolvedTesDateProps } from '../props'

interface DateInputOptions {
  props: ResolvedTesDateProps
  state: TesDateState
  order: ComputedRef<readonly FieldName[]>
  locale: ComputedRef<string>
  announcer: Announcer
  announceUserEdit: () => void
}

const NOT_TYPED = new Set(['insertFromPaste', 'insertFromDrop', 'insertReplacementText'])

export function useDateInput({ props, state, order, locale, announcer, announceUserEdit }: DateInputOptions) {
  function updateFromUserInput(field: FieldName, event: Event): void {
    const { isComposing, inputType } = event as InputEvent
    if (!isComposing) normalizeField(field, event.target as HTMLInputElement, !NOT_TYPED.has(inputType))
  }

  function finishComposition(field: FieldName, event: CompositionEvent): void {
    normalizeField(field, event.target as HTMLInputElement, true)
  }

  function fillFromPastedDate(event: ClipboardEvent): void {
    if (props.readonly) return
    const pasted = parsePastedDate(event.clipboardData?.getData('text') ?? '', order.value)
    if (!pasted) return

    event.preventDefault()
    commit(textsOfDate(pasted))
    const date = dateOfTexts(state.texts)
    if (date) announcer.announceNow(formatLongDate(date, locale.value))
  }

  function normalizeField(field: FieldName, input: HTMLInputElement, typed: boolean): void {
    const caret = input.selectionStart ?? input.value.length
    const { digits, rejectedCharacters } = normalizeDigits(input.value, field)
    if (typed) reportTypedCharacters(rejectedCharacters)
    if (input.value !== digits) {
      const caretAfterNormalizing = normalizeDigits(input.value.slice(0, caret), field).digits.length
      input.value = digits
      input.setSelectionRange(caretAfterNormalizing, caretAfterNormalizing)
    }
    commit({ ...state.texts, [field]: digits })
  }

  function reportTypedCharacters(rejected: boolean): void {
    if (rejected) announcer.announceOnceTypingPauses(() => props.textInvalidCharacter)
    else announcer.clear()
  }

  function commit(texts: DateTexts): void {
    state.dirty = true
    state.edited = true
    state.customError = ''
    if (areSameTexts(texts, state.texts)) return
    state.texts = texts
    announceUserEdit()
  }

  return { updateFromUserInput, finishComposition, fillFromPastedDate }
}
