import { describe, expect, it } from 'vitest'

import { MapArea } from '../../domain/entities/MapArea'
import { Player } from '../../domain/entities/Player'
import type { MapDefinition } from '../../domain/models/MapDefinition'
import { MapAreaDistanceService } from '../../domain/services/MapAreaDistanceService'
import { MapAreaService } from '../../domain/services/MapAreaService'
import { Position } from '../../domain/value-objects/Position'
import type { MapRepository } from '../ports/MapRepository'
import { FindNearestMapAreaUseCase } from './FindNearestMapAreaUseCase'

class FakeMapRepository implements MapRepository {
  constructor(private readonly map: MapDefinition | null) {}

  getById(): MapDefinition | null {
    return this.map
  }
}

function square(id: string, x: number, y: number, size: number): MapArea {
  return new MapArea(id, id, [
    {
      exterior: [
        new Position(x, y),
        new Position(x + size, y),
        new Position(x + size, y + size),
        new Position(x, y + size),
      ],
      holes: [],
    },
  ])
}

function createMap(areas: readonly MapArea[], limitedSilhouette = false): MapDefinition {
  const silhouetteMax = limitedSilhouette ? 0.5 : 1

  return {
    id: 'de_test',
    name: 'Test',
    imagePath: '/test.png',
    width: 1024,
    height: 1024,
    silhouette: {
      polygons: [
        {
          exterior: [
            new Position(0, 0),
            new Position(silhouetteMax, 0),
            new Position(silhouetteMax, silhouetteMax),
            new Position(0, silhouetteMax),
          ],
          holes: [],
        },
      ],
    },
    areas,
  }
}

function useCase(map: MapDefinition | null): FindNearestMapAreaUseCase {
  return new FindNearestMapAreaUseCase(
    new FakeMapRepository(map),
    new MapAreaService(),
    new MapAreaDistanceService(),
  )
}

describe('FindNearestMapAreaUseCase', () => {
  it('wählt den Callout mit dem kleinsten Abstand zur Polygonkante', () => {
    const first = square('a', 0, 0, 0.2)
    const second = square('b', 0.5, 0.5, 0.2)
    const map = createMap([first, second])
    const player = new Player('p', 'de_test', new Position(0.4, 0.6))

    expect(useCase(map).execute(player)).toBe(second)
  })

  it('verwendet bei Gleichstand die Reihenfolge in map.areas', () => {
    const first = square('a', 0, 0, 0.2)
    const second = square('b', 0.5, 0.5, 0.2)
    const map = createMap([first, second])
    const player = new Player('p', 'de_test', new Position(0.35, 0.35))

    expect(useCase(map).execute(player)).toBe(first)
  })

  it('liefert außerhalb der Silhouette null', () => {
    const map = createMap([square('a', 0, 0, 1)], true)
    const player = new Player('p', 'de_test', new Position(0.9, 0.9))

    expect(useCase(map).execute(player)).toBeNull()
  })

  it('liefert null, wenn die Map nicht existiert', () => {
    const player = new Player('p', 'de_test', new Position(0.5, 0.5))

    expect(useCase(null).execute(player)).toBeNull()
  })

  it('berücksichtigt mehrere Polygonteile eines Callouts', () => {
    const multi = new MapArea('multi', 'Multi', [
      square('a', 0, 0, 0.2).polygons[0]!,
      square('b', 0.5, 0.5, 0.2).polygons[0]!,
    ])
    const other = square('other', 0.8, 0.8, 0.1)
    const map = createMap([multi, other])
    const player = new Player('p', 'de_test', new Position(0.45, 0.6))

    expect(useCase(map).execute(player)).toBe(multi)
  })
})
