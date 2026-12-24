import { type Announcer, formatList } from '@teselia/shared'
import type { ComputedRef } from 'vue'
import { addFiles } from '../core/file-list'
import type { TesFileState } from '../element'
import type { ResolvedTesFileProps } from '../props'

interface FileListOptions {
  props: ResolvedTesFileProps
  state: TesFileState
  locale: ComputedRef<string>
  announcer: Announcer
  announceUserEdit: () => void
}

const MAX_NAMES_TO_READ = 3
const SENTENCE_SEPARATOR = '. '

export function useFileList({ props, state, locale, announcer, announceUserEdit }: FileListOptions) {
  function add(incoming: readonly File[], notices: readonly string[] = []): void {
    if (!props.multiple && incoming.length > 1) {
      report([], [...notices, props.textOneFile])
      return
    }

    const { files, added, duplicates } = addFiles(state.files, incoming)
    const allNotices = duplicates.length > 0 ? [...notices, duplicateNotice(duplicates)] : notices
    report(added, allNotices)
    if (added.length > 0) commit(props.multiple ? files : added)
  }

  function remove(file: File): void {
    state.notices = []
    announcer.announceNow(props.textRemoved.replaceAll('{file}', () => file.name))
    commit(state.files.filter((other) => other !== file))
  }

  function commit(files: readonly File[]): void {
    state.files = files
    state.customError = ''
    announceUserEdit()
  }

  function report(added: readonly File[], notices: readonly string[]): void {
    state.notices = notices
    const sentences = added.length > 0 ? [additionText(added), ...notices] : notices
    if (sentences.length > 0) announcer.announceNow(sentences.join(SENTENCE_SEPARATOR))
  }

  function additionText(added: readonly File[]): string {
    if (added.length <= MAX_NAMES_TO_READ) return props.textAdded.replaceAll('{files}', () => namesOf(added))
    const count = new Intl.NumberFormat(locale.value).format(added.length)
    return props.textAddedMany.replaceAll('{count}', count)
  }

  function duplicateNotice(duplicates: readonly File[]): string {
    return props.textDuplicate.replaceAll('{files}', () => namesOf(duplicates))
  }

  function namesOf(files: readonly File[]): string {
    return formatList(files.map((file) => file.name), locale.value)
  }

  return { add, remove }
}
