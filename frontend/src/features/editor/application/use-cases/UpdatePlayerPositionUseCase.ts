import type { PlayerCalloutState } from '../models/PlayerCalloutState'
import type { MapRepository } from '../ports/MapRepository'
import { Player } from '../../domain/entities/Player'
import type { MapAreaService } from '../../domain/services/MapAreaService'
import { Position } from '../../domain/value-objects/Position'
import type { FindNearestMapAreaUseCase } from './FindNearestMapAreaUseCase'
import type { FindPlayerMapAreaUseCase } from './FindPlayerMapAreaUseCase'

const PLAYER_ID = 'player-1'

export interface UpdatePlayerPositionInput {
  readonly mapId: string
  readonly position: {
    readonly x: number
    readonly y: number
  }
}

/**
 * Koordiniert die fachliche Spieleraktualisierung: Map laden,
 * Silhouette prüfen, Player erzeugen, exakten Callout ermitteln und
 * bei Bedarf den nächstgelegenen Callout als Fallback verwenden.
 */
export class UpdatePlayerPositionUseCase {
  constructor(
    private readonly maps: MapRepository,
    private readonly mapAreaService: MapAreaService,
    private readonly findPlayerMapAreaUseCase: FindPlayerMapAreaUseCase,
    private readonly findNearestMapAreaUseCase: FindNearestMapAreaUseCase,
  ) {}

  execute(input: UpdatePlayerPositionInput): PlayerCalloutState | null {
    const map = this.maps.getById(input.mapId)

    if (!map) {
      return null
    }

    const position = new Position(input.position.x, input.position.y)

    if (!this.mapAreaService.isInsideSilhouette(position, map.silhouette)) {
      return null
    }

    const player = new Player(PLAYER_ID, map.id, position)
    const exactArea = this.findPlayerMapAreaUseCase.execute(player)

    if (exactArea) {
      return { player, area: exactArea, matchType: 'exact' }
    }

    const nearestArea = this.findNearestMapAreaUseCase.execute(player)

    return {
      player,
      area: nearestArea,
      matchType: nearestArea ? 'nearest' : 'exact',
    }
  }
}
