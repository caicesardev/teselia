import { type ListOption, OBSERVED_OPTION_CHANGES, elementOfOption, readOptions } from '@teselia/shared'
import { defineCustomElement, markRaw, reactive } from 'vue'
import TesMultiselectComponent from './TesMultiselect.ce.vue'
import { defaultValuesOf, findOptions, haveSameValues, uniqueValues } from './core/chosen-values'
import { restoreState } from './core/saved-state'

/** @internal */
export interface TesMultiselectState {
  options: ListOption[]
  name: string
  values: readonly string[] | null
  unknownText: string
  disabledByForm: boolean
  edited: boolean
  errorsVisible: boolean
  customError: string
}

const VueTesMultiselect = defineCustomElement(TesMultiselectComponent, {
  shadowRootOptions: { delegatesFocus: true },
})

export class TesMultiselectElement extends VueTesMultiselect {
  static formAssociated = true
  static observedAttributes = ['name']

  readonly internals: ElementInternals

  /** @internal */
  readonly state: TesMultiselectState = reactive({
    options: [],
    name: '',
    values: null,
    unknownText: '',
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
  get chosenValues(): readonly string[] {
    this.readPendingOptions()
    return this.state.values ?? defaultValuesOf(this.state.options)
  }

  /** @internal */
  get chosenOptions(): ListOption[] {
    const { chosenValues } = this
    return findOptions(this.state.options, chosenValues)
  }

  get value(): string[] {
    return this.chosenOptions.map((option) => option.value)
  }

  set value(values: Iterable<string> | null) {
    this.readPendingOptions()
    const next = uniqueValues(values)
    if (!this.state.values || !haveSameValues(this.state.values, next)) this.state.values = next
  }

  get selectedOptions(): HTMLOptionElement[] {
    return this.chosenOptions.map(elementOfOption).filter((element) => element !== null)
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

  attributeChangedCallback(_name: string, _previous: string | null, next: string | null): void {
    this.state.name = next ?? ''
  }

  formResetCallback(): void {
    this.state.values = null
    this.state.unknownText = ''
    this.state.edited = false
    this.state.errorsVisible = false
    this.state.customError = ''
  }

  formDisabledCallback(disabled: boolean): void {
    this.state.disabledByForm = disabled
  }

  formStateRestoreCallback(saved: string | File | FormData | null, _mode: 'restore' | 'autocomplete'): void {
    if (saved instanceof FormData) Object.assign(this.state, restoreState(saved))
  }

  private readPendingOptions(): void {
    if (this.optionsObserver.takeRecords().length > 0) this.updateOptions()
  }

  private updateOptions(): void {
    this.state.options = markRaw(readOptions(this))
  }
}
