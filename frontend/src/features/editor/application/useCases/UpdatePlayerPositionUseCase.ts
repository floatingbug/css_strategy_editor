import type { PlayerCalloutState } from '../models/PlayerCalloutState'
import type { MapRepository } from '../ports/MapRepository'
import type { Player } from '../../domain/entities/Player'
import type { MapAreaService } from '../../domain/services/MapAreaService'
import { Position } from '../../domain/valueObjects/Position'
import type { FindNearestMapAreaUseCase } from './FindNearestMapAreaUseCase'
import type { FindPlayerMapAreaUseCase } from './FindPlayerMapAreaUseCase'

export interface UpdatePlayerPositionInput {
  readonly mapId: string
  readonly position: {
    readonly x: number
    readonly y: number
  }
}

/**
 * Koordiniert die fachliche Spieleraktualisierung: Map laden,
 * Silhouette prüfen, den Spieler verschieben, exakten Callout ermitteln und
 * bei Bedarf den nächstgelegenen Callout als Fallback verwenden.
 */
export class UpdatePlayerPositionUseCase {
  constructor(
    private readonly player: Player,
    private readonly mapRepository: MapRepository,
    private readonly mapAreaService: MapAreaService,
    private readonly findPlayerMapAreaUseCase: FindPlayerMapAreaUseCase,
    private readonly findNearestMapAreaUseCase: FindNearestMapAreaUseCase,
  ) {}

  execute(input: UpdatePlayerPositionInput): PlayerCalloutState | null {
    const map = this.mapRepository.getById(input.mapId)

    if (!map) {
      return null
    }

    const position = new Position(input.position.x, input.position.y)

    if (!this.mapAreaService.isInsideSilhouette(position, map.silhouette)) {
      return null
    }

    this.player.moveTo(position)
    const exactArea = this.findPlayerMapAreaUseCase.execute(this.player)

    if (exactArea) {
      return { player: this.player, area: exactArea, matchType: 'exact' }
    }

    const nearestArea = this.findNearestMapAreaUseCase.execute(this.player)

    return {
      player: this.player,
      area: nearestArea,
      matchType: nearestArea ? 'nearest' : 'exact',
    }
  }
}
