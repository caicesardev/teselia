const LAST_RESORT_LOCALE = 'en'

export function resolveLocale(candidates: ReadonlyArray<string | null | undefined>): string {
  for (const candidate of candidates) {
    const locale = canonicalLocale(candidate)
    if (locale) return locale
  }
  return LAST_RESORT_LOCALE
}

export function canonicalLocale(candidate: string | null | undefined): string | undefined {
  if (!candidate?.trim()) return undefined
  try {
    return Intl.getCanonicalLocales(candidate.trim())[0]
  } catch {
    return undefined
  }
}
