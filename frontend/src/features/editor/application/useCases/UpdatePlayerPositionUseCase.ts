import type { Player } from '../../domain/entities/player/Player'
import type { MapDefinition } from '../../domain/models/MapDefinition'
import type { MapAreaService } from '../../domain/services/MapAreaService'
import { PlayerPosition } from '../../domain/valueObjects/PlayerPosition'

export interface UpdatePlayerPositionInput {
  readonly x: number
  readonly y: number
}

/**
 * Prüft die Silhouette und verschiebt den Spieler. Die Callout-Erkennung
 * gehört zu einem eigenen Use Case und wird vom Controller orchestriert.
 */
export class UpdatePlayerPositionUseCase {
  constructor(
    private readonly player: Player,
    private readonly map: MapDefinition,
    private readonly mapAreaService: MapAreaService,
  ) {}

  execute(input: UpdatePlayerPositionInput): Player | null {
    const position = new PlayerPosition(this.player.id, input.x, input.y)

    if (!this.mapAreaService.isInsideSilhouette(position, this.map.silhouette)) {
      return null
    }

    this.player.moveTo(position)

    return this.player
  }
}
