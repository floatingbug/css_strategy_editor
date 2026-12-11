import { describe, expect, it } from 'vitest'

import { Player } from '../../domain/entities/player/Player'
import type { MapDefinition } from '../../domain/models/MapDefinition'
import { MapAreaService } from '../../domain/services/MapAreaService'
import { Position } from '../../domain/valueObjects/Position'
import { UpdatePlayerPositionUseCase } from './UpdatePlayerPositionUseCase'

function createMap(silhouetteMax = 1): MapDefinition {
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
    areas: [],
  }
}

function useCase(
  map: MapDefinition,
  player = new Player('player-1', 'de_test'),
): UpdatePlayerPositionUseCase {
  return new UpdatePlayerPositionUseCase(player, map, new MapAreaService())
}

describe('UpdatePlayerPositionUseCase', () => {
  it('verschiebt den Spieler auf die normalisierte Position', () => {
    const player = new Player('player-1', 'de_test')

    const result = useCase(createMap(), player).execute({ x: 0.2, y: 0.3 })

    expect(result).toBe(player)
    expect(player.position?.playerId).toBe('player-1')
    expect(player.position?.x).toBeCloseTo(0.2)
    expect(player.position?.y).toBeCloseTo(0.3)
  })

  it('liefert außerhalb der Silhouette null und lässt die Position unverändert', () => {
    const player = new Player('player-1', 'de_test')

    const result = useCase(createMap(0.5), player).execute({ x: 0.9, y: 0.9 })

    expect(result).toBeNull()
    expect(player.position).toBeNull()
  })
})
