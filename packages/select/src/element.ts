import { type ListOption, OBSERVED_OPTION_CHANGES, elementOfOption, findOption, readOptions } from '@teselia/shared'
import { defineCustomElement, markRaw, reactive } from 'vue'
import TesSelectComponent from './TesSelect.ce.vue'
import { type Choice, defaultValueOf, restoreChoice } from './core/choice'

/** @internal */
export interface TesSelectState {
  options: ListOption[]
  valueAttribute: string | null
  choice: Choice | null
  disabledByForm: boolean
  edited: boolean
  errorsVisible: boolean
  customError: string
}

const VueTesSelect = defineCustomElement(TesSelectComponent, {
  shadowRootOptions: { delegatesFocus: true },
})

export class TesSelectElement extends VueTesSelect {
  static formAssociated = true
  static observedAttributes = ['value']

  readonly internals: ElementInternals

  /** @internal */
  readonly state: TesSelectState = reactive({
    options: [],
    valueAttribute: null,
    choice: null,
    disabledByForm: false,
    edited: false,
    errorsVisible: false,
    customError: '',
  })

  private readonly optionsObserver = new MutationObserver(() => this.updateOptions())

  constructor(initialProps?: Record<string, unknown>) {
    super(initialProps)
    this.internals = this.attachInternals()
    this.optionsObserver.observe(this, OBSERVED_OPTION_CHANGES)
    this.updateOptions()
  }

  /** @internal */
  get choice(): Choice {
    return this.state.choice ?? { value: this.state.valueAttribute ?? defaultValueOf(this.state.options) }
  }

  get value(): string {
    return this.chosenOption?.value ?? ''
  }

  set value(value: string) {
    this.readPendingOptions()
    const next = String(value ?? '')
    const { choice } = this.state
    const isAlreadySet = choice !== null && 'value' in choice && choice.value === next
    if (!isAlreadySet) this.state.choice = { value: next }
  }

  get selectedOption(): HTMLOptionElement | null {
    return elementOfOption(this.chosenOption)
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
    if (name === 'value') this.state.valueAttribute = next
  }

  formResetCallback(): void {
    this.state.choice = null
    this.state.edited = false
    this.state.errorsVisible = false
    this.state.customError = ''
  }

  formDisabledCallback(disabled: boolean): void {
    this.state.disabledByForm = disabled
  }

  formStateRestoreCallback(saved: string | File | FormData | null, _mode: 'restore' | 'autocomplete'): void {
    if (typeof saved === 'string') this.state.choice = restoreChoice(saved)
  }

  private get chosenOption(): ListOption | undefined {
    this.readPendingOptions()
    const { choice } = this
    return 'value' in choice ? findOption(this.state.options, choice.value) : undefined
  }

  private readPendingOptions(): void {
    if (this.optionsObserver.takeRecords().length > 0) this.updateOptions()
  }

  private updateOptions(): void {
    this.state.options = markRaw(readOptions(this))
  }
}
