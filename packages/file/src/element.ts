import { defineCustomElement, reactive } from 'vue'
import TesFileComponent from './TesFile.ce.vue'
import { addFiles } from './core/file-list'

export interface TesFileState {
  files: readonly File[]
  notices: readonly string[]
  name: string
  disabledByForm: boolean
  errorsVisible: boolean
  customError: string
}

const VueTesFile = defineCustomElement(TesFileComponent, {
  shadowRootOptions: { delegatesFocus: true },
})

export class TesFileElement extends VueTesFile {
  static formAssociated = true
  static observedAttributes = ['name']

  readonly internals: ElementInternals

  readonly state: TesFileState = reactive({
    files: [],
    notices: [],
    name: '',
    disabledByForm: false,
    errorsVisible: false,
    customError: '',
  })

  constructor(initialProps?: Record<string, unknown>) {
    super(initialProps)
    this.internals = this.attachInternals()
  }

  get files(): File[] {
    return [...this.state.files]
  }

  set files(files: Iterable<File> | null) {
    this.state.files = addFiles([], [...(files ?? [])]).files
    this.state.notices = []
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
  }

  checkValidity(): boolean {
    return this.internals.checkValidity()
  }

  reportValidity(): boolean {
    return this.internals.reportValidity()
  }

  override focus(options?: FocusOptions): void {
    const removeWrongFile = this.shadowRoot?.querySelector<HTMLButtonElement>('.file-invalid .remove')
    if (removeWrongFile) removeWrongFile.focus(options)
    else super.focus(options)
  }

  attributeChangedCallback(_name: string, _previous: string | null, next: string | null): void {
    this.state.name = next ?? ''
  }

  formResetCallback(): void {
    this.state.files = []
    this.state.notices = []
    this.state.errorsVisible = false
    this.state.customError = ''
  }

  formDisabledCallback(disabled: boolean): void {
    this.state.disabledByForm = disabled
  }

  formStateRestoreCallback(saved: string | File | FormData | null, _mode: 'restore' | 'autocomplete'): void {
    if (saved instanceof FormData) this.files = [...saved.values()].filter((entry) => entry instanceof File)
  }
}
