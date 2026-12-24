import { describe, expect, it } from 'vitest'
import { isAccepted, isValidToken, splitAccept } from '../../src/core/accept'

const jpeg = { name: 'Photo.JPG', type: 'image/jpeg' }
const heicWithoutType = { name: 'IMG_1.HEIC', type: '' }
const pdf = { name: 'cv.pdf', type: 'application/pdf' }

describe('isAccepted', () => {
  it.each([undefined, '', ' , '])('accepts anything when accept is %o', (accept) => {
    expect(isAccepted(pdf, accept)).toBe(true)
  })

  it('matches extensions, types and groups, ignoring case and spaces', () => {
    expect(isAccepted(jpeg, '.jpg')).toBe(true)
    expect(isAccepted(jpeg, ' .PNG , Image/JPEG ')).toBe(true)
    expect(isAccepted(jpeg, 'image/*')).toBe(true)
    expect(isAccepted(jpeg, '*/*')).toBe(true)
  })

  it('rejects a file that matches nothing', () => {
    expect(isAccepted(pdf, 'image/*,.docx')).toBe(false)
    expect(isAccepted(pdf, '.df')).toBe(false)
    expect(isAccepted({ name: 'a.txt', type: 'images/other' }, 'image/*')).toBe(false)
  })

  it('accepts a file without a type when it could match a type or a group', () => {
    expect(isAccepted(heicWithoutType, 'image/*')).toBe(true)
    expect(isAccepted(heicWithoutType, 'image/jpeg,.pdf')).toBe(true)
  })

  it('rejects a file without a type when only extensions are accepted', () => {
    expect(isAccepted(heicWithoutType, '.jpg,.png')).toBe(false)
    expect(isAccepted(heicWithoutType, '.jpg,.heic')).toBe(true)
  })

  it('matches extensions with several dots', () => {
    expect(isAccepted({ name: 'backup.tar.gz', type: '' }, '.tar.gz')).toBe(true)
  })

  it('ignores entries that are not valid', () => {
    expect(isAccepted(pdf, 'pdf')).toBe(true)
    expect(isAccepted(pdf, 'pdf,.png')).toBe(false)
  })
})

describe('accept entries', () => {
  it('are split, trimmed and lowercased', () => {
    expect(splitAccept(' .PDF, image/* ,,')).toEqual(['.pdf', 'image/*'])
  })

  it('are extensions, types or groups', () => {
    expect(['.pdf', 'image/*', 'application/vnd.ms-excel'].every(isValidToken)).toBe(true)
    expect(['pdf', '.', '*', 'image/', '/png'].some(isValidToken)).toBe(false)
  })
})
