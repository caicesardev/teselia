export enum MatchRank {
  TextStart,
  WordStart,
  Inside,
}

const DIACRITICS = /\p{M}/gu
const WORD_SEPARATORS = /[\s\-'’(),.&]+/

export function rankMatch(foldedText: string, foldedNeedle: string): MatchRank | undefined {
  if (foldedText.startsWith(foldedNeedle)) return MatchRank.TextStart
  if (foldedText.split(WORD_SEPARATORS).some((word) => word.startsWith(foldedNeedle))) return MatchRank.WordStart
  if (foldedText.includes(foldedNeedle)) return MatchRank.Inside
  return undefined
}

export function foldForSearch(text: string, locale: string): string {
  return text.normalize('NFD').replace(DIACRITICS, '').toLocaleLowerCase(locale)
}
