const PLAIN_AMOUNT = /^\d+(\.\d+)?$/
const MAX_EXACT_DIGITS = 15

export function parsePlainAmount(value: string | number | null | undefined): string {
  const text = String(value ?? '').trim()
  if (!PLAIN_AMOUNT.test(text)) return ''
  const [whole = '', fraction = ''] = text.split('.')
  return joinAmount(whole, fraction)
}

export function joinAmount(whole: string, fraction: string): string {
  const significantWhole = whole.replace(/^0+(?=\d)/, '')
  return fraction ? `${significantWhole}.${fraction}` : significantWhole
}

export function decimalsOf(amount: string): number {
  return significantFraction(amount).length
}

export function decimalsToWrite(amount: string, decimals: number): number {
  const fraction = amount.split('.')[1] ?? ''
  return decimalsOf(amount) > decimals ? fraction.length : decimals
}

export function withDecimals(amount: string, decimals: number): string {
  const [whole = ''] = amount.split('.')
  return joinAmount(whole, significantFraction(amount).padEnd(decimals, '0'))
}

export function isExact(amount: string, decimals: number): boolean {
  const [whole = ''] = amount.split('.')
  return whole.length + decimals <= MAX_EXACT_DIGITS
}

export function largestExactAmount(decimals: number): string {
  return joinAmount('9'.repeat(MAX_EXACT_DIGITS - decimals), '9'.repeat(decimals))
}

function significantFraction(amount: string): string {
  return (amount.split('.')[1] ?? '').replace(/0+$/, '')
}
