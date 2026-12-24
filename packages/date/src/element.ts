import { defineCustomElement, reactive } from 'vue'
import TesDateComponent from './TesDate.ce.vue'
import { type DateTexts, EMPTY_TEXTS, isoValueOfTexts, restoreTexts, textsOfIsoValue } from './core/date-texts'

export interface TesDateState {
  texts: DateTexts
  dirty: boolean
  disabledByForm: boolean
  edited: boolean
  errorsVisible: boolean
  customError: string
}

const VueTesDate = defineCustomElement(TesDateComponent, {
  shadowRootOptions: { delegatesFocus: true },
})

export class TesDateElement extends VueTesDate {
  static formAssociated = true
  static observedAttributes = ['value']

  readonly internals: ElementInternals

  readonly state: TesDateState = reactive({
    texts: EMPTY_TEXTS,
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
    return isoValueOfTexts(this.state.texts)
  }

  set value(value: string) {
    this.state.texts = this.textsOf(value)
    this.state.dirty = true
  }

  get complete(): boolean {
    return this.value !== ''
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

  override focus(options?: FocusOptions): void {
    const failingField = this.shadowRoot?.querySelector<HTMLInputElement>('[aria-invalid="true"]')
    if (failingField) failingField.focus(options)
    else super.focus(options)
  }

  attributeChangedCallback(name: string, _previous: string | null, next: string | null): void {
    if (name === 'value' && !this.state.dirty) this.state.texts = this.textsOf(next)
  }

  formResetCallback(): void {
    this.state.texts = textsOfIsoValue(this.defaultValue)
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
    this.state.texts = restoreTexts(saved)
    this.state.dirty = true
  }

  private textsOf(value: string | null | undefined): DateTexts {
    const texts = textsOfIsoValue(value)
    if (import.meta.env.DEV && value && texts === EMPTY_TEXTS) {
      console.warn(`[tes-date] "${value}" is not a real date in the format YYYY-MM-DD, so the value is empty.`)
    }
    return texts
  }
}
