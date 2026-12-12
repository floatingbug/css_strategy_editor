import { Point } from 'pixi.js'

import type { PlayerPositionChange } from '../../application/models/PlayerPositionChange'
import type { UpdatePlayerPositionUseCase } from '../../application/useCases/UpdatePlayerPositionUseCase'
import type { Position } from '../../domain/valueObjects/Position'
import type { MapViewport } from '../../editor/pixi/MapViewport'

export interface PlayerControllerOptions {
  readonly updatePlayerPositionUseCase: UpdatePlayerPositionUseCase
  readonly onPlayerPositionChange: (change: PlayerPositionChange) => void
}

/**
 * Interface-Adapter für genau einen Spieler. Er nimmt Pixi-Punkte entgegen,
 * ruft den Use Case auf und gibt die neue Position wieder als Pixi-Point
 * zurück. Der Callout kommt später vom Server.
 */
export class PlayerController {
  private readonly options: PlayerControllerOptions
  private position: Position | null = null

  constructor(options: PlayerControllerOptions) {
    this.options = options
  }

  movePlayer(point: Point, viewport: MapViewport): Point | null {
    const player = this.options.updatePlayerPositionUseCase.execute(
      viewport.screenToNormalized(point),
    )

    if (!player.position) {
      return null
    }

    this.position = player.position
    this.options.onPlayerPositionChange({
      playerId: player.id,
      position: player.position,
      callout: null,
    })

    const screen = viewport.normalizedToScreen(player.position)

    return new Point(screen.x, screen.y)
  }

  getPosition(): Position | null {
    return this.position
  }
}
