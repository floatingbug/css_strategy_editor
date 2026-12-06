import { describe, expect, it } from 'vitest'

import { MapArea } from '../../domain/entities/MapArea'
import type { MapDefinition } from '../../domain/models/MapDefinition'
import { MapAreaDistanceService } from '../../domain/services/MapAreaDistanceService'
import { MapAreaService } from '../../domain/services/MapAreaService'
import { Position } from '../../domain/value-objects/Position'
import type { MapRepository } from '../ports/MapRepository'
import { FindNearestMapAreaUseCase } from './FindNearestMapAreaUseCase'
import { FindPlayerMapAreaUseCase } from './FindPlayerMapAreaUseCase'
import { UpdatePlayerPositionUseCase } from './UpdatePlayerPositionUseCase'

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

function createMap(areas: readonly MapArea[], silhouetteMax = 1): MapDefinition {
  return {
    id: 'de_test',
    name: 'Test',
    imagePath: '/test.png',
    width: 1000,
    height: 1000,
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

function useCase(map: MapDefinition | null): UpdatePlayerPositionUseCase {
  const repository = new FakeMapRepository(map)
  const mapAreaService = new MapAreaService()

  return new UpdatePlayerPositionUseCase(
    repository,
    mapAreaService,
    new FindPlayerMapAreaUseCase(repository, mapAreaService),
    new FindNearestMapAreaUseCase(repository, mapAreaService, new MapAreaDistanceService()),
  )
}

describe('UpdatePlayerPositionUseCase', () => {
  it('erkennt einen exakten Callout und erzeugt den Player', () => {
    const area = square('a', 0.1, 0.1, 0.2)
    const result = useCase(createMap([area])).execute({
      mapId: 'de_test',
      position: { x: 0.2, y: 0.2 },
    })

    expect(result?.player.id).toBe('player-1')
    expect(result?.player.mapId).toBe('de_test')
    expect(result?.player.position.x).toBeCloseTo(0.2)
    expect(result?.player.position.y).toBeCloseTo(0.2)
    expect(result?.area).toBe(area)
    expect(result?.matchType).toBe('exact')
  })

  it('verwendet den nächstgelegenen Callout als Fallback', () => {
    const first = square('a', 0.1, 0.1, 0.2)
    const second = square('b', 0.6, 0.6, 0.2)
    const result = useCase(createMap([first, second])).execute({
      mapId: 'de_test',
      position: { x: 0.4, y: 0.6 },
    })

    expect(result?.area).toBe(second)
    expect(result?.matchType).toBe('nearest')
  })

  it('liefert außerhalb der Silhouette null', () => {
    const result = useCase(createMap([square('a', 0.1, 0.1, 0.2)], 0.5)).execute({
      mapId: 'de_test',
      position: { x: 0.9, y: 0.9 },
    })

    expect(result).toBeNull()
  })

  it('liefert bei einer unbekannten Map null', () => {
    const result = useCase(null).execute({
      mapId: 'de_unknown',
      position: { x: 0.5, y: 0.5 },
    })

    expect(result).toBeNull()
  })
})
