import type { FindNearestMapAreaUseCase } from '../../application/use-cases/FindNearestMapAreaUseCase'
import type { FindPlayerMapAreaUseCase } from '../../application/use-cases/FindPlayerMapAreaUseCase'
import type { MapArea } from '../../domain/entities/MapArea'
import type { MapDefinition } from '../../domain/models/MapDefinition'
import { Player } from '../../domain/entities/Player'
import type { MapAreaService } from '../../domain/services/MapAreaService'
import { Position } from '../../domain/value-objects/Position'

const PLAYER_ID = 'player-1'

export interface ScreenPoint {
  readonly x: number
  readonly y: number
}

export type ScreenToNormalized = (point: ScreenPoint) => ScreenPoint

export interface MapPlayerState {
  readonly player: Player | null
  readonly area: MapArea | null
  readonly matchType: 'exact' | 'nearest'
}

export interface MapControllerOptions {
  readonly map: MapDefinition
  readonly mapAreaService: MapAreaService
  readonly findPlayerMapAreaUseCase: FindPlayerMapAreaUseCase
  readonly findNearestMapAreaUseCase: FindNearestMapAreaUseCase
  readonly screenToNormalized: ScreenToNormalized
  readonly onStateChange: (state: MapPlayerState) => void
}

/**
 * Interface-Adapter für genau einen Spieler. Der Controller normalisiert die
 * Bildschirmkoordinaten, validiert die Silhouette und ruft die bestehenden
 * Use Cases für die Callout-Erkennung auf. Er kennt weder PixiJS noch Vue.
 */
export class MapController {
  private readonly options: MapControllerOptions
  private dragging = false

  constructor(options: MapControllerOptions) {
    this.options = options
  }

  handlePointerDown(point: ScreenPoint, button: number): void {
    if (button !== 0) {
      return
    }

    const position = this.toPosition(point)

    if (!this.isInsideSilhouette(position)) {
      this.dragging = false
      return
    }

    this.dragging = true
    this.updatePlayer(position)
  }

  handlePointerMove(point: ScreenPoint): void {
    if (!this.dragging) {
      return
    }

    const position = this.toPosition(point)

    if (this.isInsideSilhouette(position)) {
      this.updatePlayer(position)
    }
  }

  handlePointerUp(): void {
    this.dragging = false
  }

  private toPosition(point: ScreenPoint): Position {
    const normalized = this.options.screenToNormalized(point)

    return new Position(normalized.x, normalized.y)
  }

  private isInsideSilhouette(position: Position): boolean {
    return this.options.mapAreaService.isInsideSilhouette(position, this.options.map.silhouette)
  }

  private updatePlayer(position: Position): void {
    const player = new Player(PLAYER_ID, this.options.map.id, position)
    const exactArea = this.options.findPlayerMapAreaUseCase.execute(player)

    if (exactArea) {
      this.options.onStateChange({ player, area: exactArea, matchType: 'exact' })
      return
    }

    const nearestArea = this.options.findNearestMapAreaUseCase.execute(player)

    this.options.onStateChange({
      player,
      area: nearestArea,
      matchType: nearestArea ? 'nearest' : 'exact',
    })
  }
}
