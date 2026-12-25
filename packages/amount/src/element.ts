import { defineCustomElement, reactive } from 'vue'
import TesAmountComponent from './TesAmount.ce.vue'
import { type AmountEntry, EMPTY_ENTRY, readEntry, restoreEntry } from './core/amount-entry'
import { type AmountFormat, createAmountFormat } from './core/amount-format'
import { decimalsOfCurrency } from './core/currency'
import { parsePlainAmount } from './core/plain-amount'

export interface TesAmountState {
  entry: AmountEntry
  format: AmountFormat
  dirty: boolean
  disabledByForm: boolean
  edited: boolean
  errorsVisible: boolean
  customError: string
}

const VueTesAmount = defineCustomElement(TesAmountComponent, {
  shadowRootOptions: { delegatesFocus: true },
})

export class TesAmountElement extends VueTesAmount {
  static formAssociated = true
  static observedAttributes = ['value']

  readonly internals: ElementInternals

  readonly state: TesAmountState = reactive({
    entry: EMPTY_ENTRY,
    format: createAmountFormat('en', undefined, decimalsOfCurrency(undefined)),
    dirty: false,
    disabledByForm: false,
    edited: false,
    errorsVisible: false,
    customError: '',
  })

  constructor(initialProps?: Record<string, unknown>) {
    super(initialProps)
    this.internals = this.attachInternals()
  }

  get value(): string {
    const reading = readEntry(this.state.entry, this.state.format)
    return reading.kind === 'amount' ? reading.amount : ''
  }

  set value(value: string | number) {
    this.state.entry = this.entryOf(value)
    this.state.dirty = true
  }

  get defaultValue(): string {
    return this.getAttribute('value') ?? ''
  }

  set defaultValue(value: string) {
    this.setAttribute('value', value)
  }

  get name(): string {
    return this.getAttribute('name') ?? ''
  }

  set name(value: string) {
    this.setAttribute('name', value)
  }

  get disabled(): boolean {
    return this.hasAttribute('disabled')
  }

  set disabled(value: boolean) {
    this.toggleAttribute('disabled', value)
  }

  get readOnly(): boolean {
    return this.hasAttribute('readonly')
  }

  set readOnly(value: boolean) {
    this.toggleAttribute('readonly', value)
  }

  get form(): HTMLFormElement | null {
    return this.internals.form
  }

  get validity(): ValidityState {
    return this.internals.validity
  }

  get validationMessage(): string {
    return this.internals.validationMessage
  }

  get willValidate(): boolean {
    return this.internals.willValidate
  }

  setCustomValidity(message: string): void {
    this.state.customError = message
    if (message) this.state.errorsVisible = true
  }

  checkValidity(): boolean {
    return this.internals.checkValidity()
  }

  reportValidity(): boolean {
    return this.internals.reportValidity()
  }

  attributeChangedCallback(name: string, _previous: string | null, next: string | null): void {
    if (name === 'value' && !this.state.dirty) this.state.entry = this.entryOf(next)
  }

  formResetCallback(): void {
    this.state.entry = { amount: parsePlainAmount(this.defaultValue) }
    this.state.dirty = false
    this.state.edited = false
    this.state.errorsVisible = false
    this.state.customError = ''
  }

  formDisabledCallback(disabled: boolean): void {
    this.state.disabledByForm = disabled
  }

  formStateRestoreCallback(saved: string | File | FormData | null, _mode: 'restore' | 'autocomplete'): void {
    if (typeof saved !== 'string') return
    this.state.entry = restoreEntry(saved)
    this.state.dirty = true
  }

  private entryOf(value: string | number | null | undefined): AmountEntry {
    const amount = parsePlainAmount(value)
    if (import.meta.env.DEV && value && !amount) {
      console.warn(`[tes-amount] "${value}" is not a plain amount such as 1234.50, so the value is empty.`)
    }
    return { amount }
  }
}
