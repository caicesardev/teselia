import type { Announcer } from '@teselia/shared'
import { computed } from 'vue'
import { readEntry, settledEntry, textOfEntry } from '../core/amount-entry'
import { formatAmount, formatWithCurrency } from '../core/amount-format'
import { type EditedText, editWithoutGrouping } from '../core/ungrouped-edit'
import type { TesAmountState } from '../element'
import type { ResolvedTesAmountProps } from '../props'

interface AmountInputOptions {
  props: ResolvedTesAmountProps
  state: TesAmountState
  announcer: Announcer
  announceUserEdit: () => void
}

export function useAmountInput({ props, state, announcer, announceUserEdit }: AmountInputOptions) {
  const text = computed(() => textOfEntry(state.entry, state.format))
  let selectionBefore: readonly [number, number] = [0, 0]
  let announcedText = ''

  function rememberSelection(event: Event): void {
    const input = event.target as HTMLInputElement
    if (!(event as InputEvent).isComposing) selectionBefore = selectionOf(input)
  }

  function updateFromUserInput(event: Event): void {
    const { isComposing, inputType } = event as InputEvent
    if (!isComposing) applyEdit(event.target as HTMLInputElement, inputType)
    if (inputType === 'insertFromPaste') announceInterpretedAmount()
  }

  function finishComposition(event: CompositionEvent): void {
    applyEdit(event.target as HTMLInputElement, 'insertCompositionText')
  }

  function applyEdit(input: HTMLInputElement, inputType: string): void {
    const edited = ungroupedOnFirstEdit(input, inputType)
    if (edited.text !== input.value) {
      input.value = edited.text
      input.setSelectionRange(edited.caret, edited.caret)
    }
    commit(edited.text)
  }

  function ungroupedOnFirstEdit(input: HTMLInputElement, inputType: string): EditedText {
    const edited = { text: input.value, caret: input.selectionStart ?? input.value.length }
    if ('typed' in state.entry) return edited
    return editWithoutGrouping({ ...edited, previous: text.value, selectionBefore, inputType }, state.format.groupSeparator)
  }

  function commit(typed: string): void {
    if (typed === text.value) return
    state.entry = { typed }
    state.dirty = true
    state.edited = true
    state.customError = ''
    announcedText = ''
    announcer.clear()
    announceUserEdit()
  }

  function settleText(): void {
    announceInterpretedAmount()
    state.entry = settledEntry(state.entry, readEntry(state.entry, state.format))
  }

  function announceInterpretedAmount(): void {
    const reading = readEntry(state.entry, state.format)
    if (reading.kind !== 'amount' || !reading.interpreted || announcedText === text.value) return

    announcedText = text.value
    announcer.announceNow(
      props.textCurrency
        ? `${formatAmount(reading.amount, state.format)} ${props.textCurrency}`
        : formatWithCurrency(reading.amount, state.format, 'name'),
    )
  }

  return { text, rememberSelection, updateFromUserInput, finishComposition, settleText }
}

function selectionOf(input: HTMLInputElement): readonly [number, number] {
  return [input.selectionStart ?? input.value.length, input.selectionEnd ?? input.value.length]
}
