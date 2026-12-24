export interface ComparableFile {
  readonly name: string
  readonly size: number
  readonly lastModified: number
}

export interface Addition<T> {
  files: T[]
  added: T[]
  duplicates: T[]
}

export function isSameFile(first: ComparableFile, second: ComparableFile): boolean {
  return first.name === second.name && first.size === second.size && first.lastModified === second.lastModified
}

export function addFiles<T extends ComparableFile>(current: readonly T[], incoming: readonly T[]): Addition<T> {
  const files = [...current]
  const added: T[] = []
  const duplicates: T[] = []
  for (const file of incoming) {
    if (files.some((existing) => isSameFile(existing, file))) {
      duplicates.push(file)
    } else {
      files.push(file)
      added.push(file)
    }
  }
  return { files, added, duplicates }
}
