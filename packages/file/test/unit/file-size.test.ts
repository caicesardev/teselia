import { describe, expect, it } from 'vitest'
import { formatFileSize, formatSizeLimit } from '../../src/core/file-size'

describe('formatFileSize', () => {
  it.each([
    [0, '0 bytes'],
    [999, '999 bytes'],
    [1_000, '1 kB'],
    [1_100_000, '1.1 MB'],
    [5_240_000, '5.3 MB'],
    [2_000_000_000, '2 GB'],
  ])('writes %i bytes as %s', (bytes, text) => {
    expect(formatFileSize(bytes, 'en')).toBe(text)
  })

  it('writes the number as the language does', () => {
    expect(formatFileSize(5_200_000, 'es')).toBe('5,2 MB')
  })
})

describe('sizes next to their limit', () => {
  it.each([5_000_000, 5_242_880, 1_048_576, 300_000])('never read the same when a file is over %i bytes', (limit) => {
    expect(formatFileSize(limit + 1, 'en')).not.toBe(formatSizeLimit(limit, 'en'))
  })

  it('write a round limit as it is', () => {
    expect(formatSizeLimit(5_000_000, 'en')).toBe('5 MB')
    expect(formatSizeLimit(5_242_880, 'en')).toBe('5.2 MB')
  })
})
