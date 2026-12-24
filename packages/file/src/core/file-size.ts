const UNITS = [
  { name: 'gigabyte', bytes: 1_000_000_000 },
  { name: 'megabyte', bytes: 1_000_000 },
  { name: 'kilobyte', bytes: 1_000 },
]

export function formatFileSize(bytes: number, locale: string): string {
  return formatSize(bytes, locale, Math.ceil)
}

export function formatSizeLimit(bytes: number, locale: string): string {
  return formatSize(bytes, locale, Math.floor)
}

function formatSize(bytes: number, locale: string, round: (tenths: number) => number): string {
  const unit = UNITS.find((candidate) => bytes >= candidate.bytes)
  if (!unit) {
    return new Intl.NumberFormat(locale, { style: 'unit', unit: 'byte', unitDisplay: 'long' }).format(bytes)
  }
  const tenths = round(bytes / (unit.bytes / 10))
  return new Intl.NumberFormat(locale, { style: 'unit', unit: unit.name, maximumFractionDigits: 1 }).format(tenths / 10)
}
