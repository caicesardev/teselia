const CURRENCY_CODE = /^[A-Z]{3}$/
const USUAL_DECIMALS = 2
const MAX_DECIMALS = 4

const CURRENCIES_BY_UNUSUAL_DECIMALS: Readonly<Record<number, string>> = {
  0: 'BIF CLP DJF GNF ISK JPY KMF KRW PYG RWF UGX UYI VND VUV XAF XOF XPF',
  3: 'BHD IQD JOD KWD LYD OMR TND',
  4: 'CLF UYW',
}

const UNUSUAL_DECIMALS = new Map(
  Object.entries(CURRENCIES_BY_UNUSUAL_DECIMALS).flatMap(([decimals, codes]) =>
    codes.split(' ').map((code) => [code, Number(decimals)] as const),
  ),
)

export function parseCurrency(code: string | undefined): string | undefined {
  const currency = code?.trim().toUpperCase()
  return currency && CURRENCY_CODE.test(currency) ? currency : undefined
}

// Browsers disagree on the decimals of 18 currencies, such as HUF or COP, so Intl cannot be trusted here.
export function decimalsOfCurrency(currency: string | undefined): number {
  return UNUSUAL_DECIMALS.get(currency ?? '') ?? USUAL_DECIMALS
}

export function parseDecimals(decimals: number | string | null | undefined): number | undefined {
  const count = Number.parseFloat(String(decimals))
  const isValid = count === Number(decimals) && Number.isInteger(count) && count >= 0 && count <= MAX_DECIMALS
  return isValid ? count : undefined
}
