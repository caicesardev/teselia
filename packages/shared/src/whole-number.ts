export function positiveIntegerOrNull(value: number | string | undefined): number | null {
  const number = Number(value)
  return Number.isInteger(number) && number > 0 ? number : null
}
