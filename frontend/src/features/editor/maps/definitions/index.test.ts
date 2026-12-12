import { describe, expect, it } from 'vitest'

import { dust2 } from './dust2'
import { getMapDefinition } from './index'
import { inferno } from './inferno'
import { mirage } from './mirage'

describe('mapDefinitions', () => {
  it.each([
    ['de_mirage', mirage],
    ['de_dust2', dust2],
    ['de_inferno', inferno],
  ])('liefert die Definition für %s', (mapId, definition) => {
    expect(getMapDefinition(mapId)).toBe(definition)
  })

  it('liefert für unbekannte Maps null', () => {
    expect(getMapDefinition('de_unknown')).toBeNull()
  })
})
