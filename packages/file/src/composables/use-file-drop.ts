import { ref } from 'vue'

interface FileDropOptions {
  isDisabled: () => boolean
  addDropped: (files: File[], includesFolders: boolean) => void
}

export function useFileDrop({ isDisabled, addDropped }: FileDropOptions) {
  const dragging = ref(false)
  let nestedEnters = 0

  function stopDragging(): void {
    nestedEnters = 0
    dragging.value = false
  }

  function enter(event: DragEvent): void {
    if (!carriesFiles(event)) return
    event.preventDefault()
    nestedEnters += 1
    dragging.value = !isDisabled()
  }

  function over(event: DragEvent): void {
    if (!event.dataTransfer || !carriesFiles(event)) return
    event.preventDefault()
    event.dataTransfer.dropEffect = isDisabled() ? 'none' : 'copy'
  }

  function leave(event: DragEvent): void {
    if (!carriesFiles(event)) return
    nestedEnters -= 1
    if (nestedEnters <= 0) stopDragging()
  }

  function drop(event: DragEvent): void {
    if (!event.dataTransfer || !carriesFiles(event)) return
    event.preventDefault()
    stopDragging()
    if (isDisabled()) return

    const items = [...event.dataTransfer.items].filter((item) => item.kind === 'file')
    const nonFolders = items.filter((item) => !isFolder(item))
    const files = nonFolders.map((item) => item.getAsFile()).filter((file) => file !== null)
    addDropped(files, nonFolders.length < items.length)
  }

  return { dragging, enter, over, leave, drop }
}

function carriesFiles(event: DragEvent): boolean {
  return event.dataTransfer?.types.includes('Files') ?? false
}

function isFolder(item: DataTransferItem): boolean {
  return item.webkitGetAsEntry()?.isDirectory ?? false
}
