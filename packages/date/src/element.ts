import { defineCustomElement } from 'vue'
import TesDateComponent from './TesDate.ce.vue'

const VueTesDate = defineCustomElement(TesDateComponent, {
  shadowRootOptions: { delegatesFocus: true },
})

export class TesDateElement extends VueTesDate {
  static formAssociated = true

  readonly internals: ElementInternals

  constructor(initialProps?: Record<string, unknown>) {
    super(initialProps)
    this.internals = this.attachInternals()
  }

  get name(): string {
    return this.getAttribute('name') ?? ''
  }

  set name(value: string) {
    this.setAttribute('name', value)
  }

  get form(): HTMLFormElement | null {
    return this.internals.form
  }
}
