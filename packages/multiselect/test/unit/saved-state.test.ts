import { describe, expect, it } from 'vitest'
import { restoreState, serializeState } from '../../src/core/saved-state'

describe('restoreState', () => {
  it.each([
    { values: ['fr', 'es'], unknownText: '' },
    { values: [], unknownText: 'fren' },
  ])('brings back %o', (state) => {
    expect(restoreState(serializeState(state))).toEqual(state)
  })
})
