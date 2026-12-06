import type { PlayerCalloutState } from '../../application/models/PlayerCalloutState'
import type { UpdatePlayerPositionUseCase } from '../../application/use-cases/UpdatePlayerPositionUseCase'

export interface ScreenPoint {
  readonly x: number
  readonly y: number
}

export type ScreenToNormalized = (point: ScreenPoint) => ScreenPoint

export interface MapControllerOptions {
  readonly mapId: string
  readonly updatePlayerPositionUseCase: UpdatePlayerPositionUseCase
  readonly screenToNormalized: ScreenToNormalized
  readonly onStateChange: (state: PlayerCalloutState) => void
}

/**
 * Interface-Adapter für genau einen Spieler. Der Controller normalisiert
 * Bildschirmkoordinaten, verwaltet den Drag-Zustand und delegiert die
 * fachliche Spieleraktualisierung an die Application-Schicht.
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

    const state = this.updatePlayer(point)

    if (!state) {
      this.dragging = false
      return
    }

    this.dragging = true
    this.options.onStateChange(state)
  }

  handlePointerMove(point: ScreenPoint): void {
    if (!this.dragging) {
      return
    }

    const state = this.updatePlayer(point)

    if (state) {
      this.options.onStateChange(state)
    }
  }

  handlePointerUp(): void {
    this.dragging = false
  }

  private updatePlayer(point: ScreenPoint): PlayerCalloutState | null {
    return this.options.updatePlayerPositionUseCase.execute({
      mapId: this.options.mapId,
      position: this.options.screenToNormalized(point),
    })
  }
}
