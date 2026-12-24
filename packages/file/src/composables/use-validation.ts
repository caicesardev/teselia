import { type ComputedRef, type Ref, computed, onBeforeUnmount, onMounted, watchEffect } from 'vue'
import { formatSizeLimit } from '../core/file-size'
import { type FieldProblem, type FileProblem, findFieldProblem, findFileProblem } from '../core/validation'
import type { TesFileElement } from '../element'
import type { ResolvedTesFileProps } from '../props'

interface ValidationOptions {
  props: ResolvedTesFileProps
  host: TesFileElement
  locale: ComputedRef<string>
  limits: { maxSize: ComputedRef<number | null>; maxFiles: ComputedRef<number | null> }
  textRequired: () => string
  chooseButton: Readonly<Ref<HTMLButtonElement | null>>
}

export function useValidation({ props, host, locale, limits, textRequired, chooseButton }: ValidationOptions) {
  const { state, internals } = host
  const { maxSize, maxFiles } = limits

  const fileProblems = computed(() =>
    state.files.map((file) => findFileProblem(file, { accept: props.accept, maxSize: maxSize.value })),
  )

  const validity = computed(() =>
    findFieldProblem({
      fileProblems: fileProblems.value,
      required: props.required,
      maxFiles: maxFiles.value,
      hasCustomError: state.customError !== '',
    }),
  )

  const message = computed(() => (validity.value ? fieldMessage(validity.value.problem) : ''))

  const visibleMessage = computed(() => {
    const waitsForSubmission = validity.value?.problem === 'required' && !state.errorsVisible
    return waitsForSubmission ? '' : message.value
  })

  const fileErrors = computed(() => fileProblems.value.map((problem) => (problem ? fileMessage(problem) : '')))

  const fieldMessageIsTheFileError = computed(() => validity.value?.problem === 'single-file')

  function fieldMessage(problem: FieldProblem): string {
    switch (problem) {
      case 'custom':
        return state.customError
      case 'required':
        return textRequired()
      case 'max-files':
        return props.textMaxFiles.replaceAll('{max}', new Intl.NumberFormat(locale.value).format(maxFiles.value ?? 0))
      case 'single-file':
        return fileErrors.value[0] ?? ''
      case 'several-files':
        return props.textFileErrors
    }
  }

  function fileMessage(problem: FileProblem): string {
    switch (problem) {
      case 'empty':
        return props.textEmpty
      case 'type':
        return props.textType
      case 'max-size':
        return props.textMaxSize.replaceAll('{max}', formatSizeLimit(maxSize.value ?? 0, locale.value))
    }
  }

  function anchor(): HTMLElement | undefined {
    const removeWrongFile = host.shadowRoot?.querySelector<HTMLButtonElement>('.file-invalid .remove')
    return removeWrongFile ?? chooseButton.value ?? undefined
  }

  function syncValidity(): void {
    if (validity.value) internals.setValidity({ [validity.value.flag]: true }, message.value, anchor())
    else internals.setValidity({})
  }

  function revealErrors(): void {
    state.errorsVisible = true
  }

  watchEffect(syncValidity, { flush: 'sync' })
  watchEffect(syncValidity, { flush: 'post' })
  onMounted(() => host.addEventListener('invalid', revealErrors))
  onBeforeUnmount(() => host.removeEventListener('invalid', revealErrors))

  return { visibleMessage, fileErrors, fieldMessageIsTheFileError }
}
