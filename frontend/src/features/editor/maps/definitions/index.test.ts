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

  it.each([
    ['de_mirage', mirage],
    ['de_dust2', dust2],
    ['de_inferno', inferno],
  ])('liefert gültige Spawn-Punkte für %s', (_mapId, definition) => {
    for (const side of ['T', 'CT'] as const) {
      expect(definition.spawnPoints[side].length).toBeGreaterThan(0)

      for (const point of definition.spawnPoints[side]) {
        expect(point.x).toBeGreaterThanOrEqual(0)
        expect(point.x).toBeLessThanOrEqual(1)
        expect(point.y).toBeGreaterThanOrEqual(0)
        expect(point.y).toBeLessThanOrEqual(1)
      }
    }
  })

  it('liefert für unbekannte Maps null', () => {
    expect(getMapDefinition('de_unknown')).toBeNull()
  })
})
