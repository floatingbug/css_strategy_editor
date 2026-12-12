import { describe, expect, it } from 'vitest'

import { MapArea } from '../../domain/entities/mapArea/MapArea'
import { Player } from '../../domain/entities/player/Player'
import type { MapDefinition } from '../../domain/models/MapDefinition'
import { MapAreaDistanceService } from '../../domain/services/MapAreaDistanceService'
import { MapAreaService } from '../../domain/services/MapAreaService'
import { Position } from '../../domain/valueObjects/Position'
import { PlayerPosition } from '../../domain/valueObjects/PlayerPosition'
import { FindCalloutUseCase } from './FindCalloutUseCase'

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

function useCase(map: MapDefinition): FindCalloutUseCase {
  return new FindCalloutUseCase(map, new MapAreaService(), new MapAreaDistanceService())
}

function playerAt(x: number, y: number): Player {
  return new Player('player-1', 'de_test', new PlayerPosition('player-1', x, y))
}

describe('FindCalloutUseCase', () => {
  it('liefert den Bereich, in dem der Spieler steht', () => {
    const siteA = square('a', 0, 0, 0.2)

    const result = useCase(createMap([siteA])).execute(playerAt(0.1, 0.1))

    expect(result.area).toBe(siteA)
    expect(result.matchType).toBe('exact')
  })

  it('wählt den Callout mit dem kleinsten Abstand zur Polygonkante', () => {
    const first = square('a', 0, 0, 0.2)
    const second = square('b', 0.5, 0.5, 0.2)

    const result = useCase(createMap([first, second])).execute(playerAt(0.4, 0.6))

    expect(result.area).toBe(second)
    expect(result.matchType).toBe('nearest')
  })

  it('verwendet bei Gleichstand die Reihenfolge in map.areas', () => {
    const first = square('a', 0, 0, 0.2)
    const second = square('b', 0.5, 0.5, 0.2)

    const result = useCase(createMap([first, second])).execute(playerAt(0.35, 0.35))

    expect(result.area).toBe(first)
    expect(result.matchType).toBe('nearest')
  })

  it('berücksichtigt mehrere Polygonteile eines Callouts', () => {
    const multi = new MapArea('multi', 'Multi', [
      square('a', 0, 0, 0.2).polygons[0]!,
      square('b', 0.5, 0.5, 0.2).polygons[0]!,
    ])
    const other = square('other', 0.8, 0.8, 0.1)

    const result = useCase(createMap([multi, other])).execute(playerAt(0.45, 0.6))

    expect(result.area).toBe(multi)
    expect(result.matchType).toBe('nearest')
  })

  it('liefert außerhalb der Silhouette keinen Callout', () => {
    const result = useCase(createMap([square('a', 0, 0, 1)], 0.5)).execute(playerAt(0.9, 0.9))

    expect(result.area).toBeNull()
    expect(result.matchType).toBe('exact')
  })

  it('liefert ohne Spielerposition keinen Callout', () => {
    const player = new Player('player-1', 'de_test')

    const result = useCase(createMap([square('a', 0, 0, 0.2)])).execute(player)

    expect(result.area).toBeNull()
    expect(result.matchType).toBe('exact')
  })
})
