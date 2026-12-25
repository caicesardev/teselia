const VALUE_ENTRY = 'value'
const TEXT_ENTRY = 'text'

export interface SavedState {
  values: readonly string[]
  unknownText: string
}

export function serializeState({ values, unknownText }: SavedState): FormData {
  const data = new FormData()
  for (const value of values) data.append(VALUE_ENTRY, value)
  data.append(TEXT_ENTRY, unknownText)
  return data
}

export function restoreState(saved: FormData): SavedState {
  return {
    values: saved.getAll(VALUE_ENTRY).map(String),
    unknownText: String(saved.get(TEXT_ENTRY) ?? ''),
  }
}
