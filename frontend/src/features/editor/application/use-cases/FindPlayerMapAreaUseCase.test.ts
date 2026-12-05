import { describe, expect, it } from 'vitest'

import { MapArea } from '../../domain/entities/MapArea'
import { Player } from '../../domain/entities/Player'
import type { MapDefinition } from '../../domain/models/MapDefinition'
import { MapAreaService } from '../../domain/services/MapAreaService'
import { Position } from '../../domain/value-objects/Position'
import type { MapRepository } from '../ports/MapRepository'
import { FindPlayerMapAreaUseCase } from './FindPlayerMapAreaUseCase'

class FakeMapRepository implements MapRepository {
  constructor(private readonly maps: readonly MapDefinition[]) {}

  getById(mapId: string): MapDefinition | null {
    return this.maps.find((map) => map.id === mapId) ?? null
  }
}

const siteA = new MapArea('a', 'A-Site', [
  {
    exterior: [
      new Position(0, 0),
      new Position(0.2, 0),
      new Position(0.2, 0.2),
      new Position(0, 0.2),
    ],
    holes: [],
  },
])

function createUseCase(maps: readonly MapDefinition[]): FindPlayerMapAreaUseCase {
  return new FindPlayerMapAreaUseCase(new FakeMapRepository(maps), new MapAreaService())
}

function createMap(areas: readonly MapArea[]): MapDefinition {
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
            new Position(1, 0),
            new Position(1, 1),
            new Position(0, 1),
          ],
          holes: [],
        },
      ],
    },
    areas,
  }
}

describe('FindPlayerMapAreaUseCase', () => {
  it('liefert den Bereich, in dem der Spieler steht', () => {
    const useCase = createUseCase([createMap([siteA])])
    const player = new Player('player-1', 'de_test', new Position(0.1, 0.1))

    expect(useCase.execute(player)).toBe(siteA)
  })

  it('liefert null, wenn die Map nicht existiert', () => {
    const useCase = createUseCase([createMap([siteA])])
    const player = new Player('player-1', 'de_unknown', new Position(0.1, 0.1))

    expect(useCase.execute(player)).toBeNull()
  })

  it('liefert null, wenn der Spieler in keinem Bereich steht', () => {
    const useCase = createUseCase([createMap([siteA])])
    const player = new Player('player-1', 'de_test', new Position(0.9, 0.9))

    expect(useCase.execute(player)).toBeNull()
  })
})
