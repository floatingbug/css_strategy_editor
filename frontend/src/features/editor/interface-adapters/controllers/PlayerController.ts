import { Point } from 'pixi.js'

import type { PlayerCalloutState } from '../../application/models/PlayerCalloutState'
import type { FindCalloutUseCase } from '../../application/useCases/FindCalloutUseCase'
import type { UpdatePlayerPositionUseCase } from '../../application/useCases/UpdatePlayerPositionUseCase'
import type { PlayerPosition } from '../../domain/valueObjects/PlayerPosition'
import type { MapViewport } from '../../editor/pixi/MapViewport'

export interface PlayerControllerOptions {
  readonly updatePlayerPositionUseCase: UpdatePlayerPositionUseCase
  readonly findCalloutUseCase: FindCalloutUseCase
  readonly onCalloutChange: (state: PlayerCalloutState) => void
}

/**
 * Interface-Adapter für genau einen Spieler. Er nimmt Pixi-Punkte entgegen,
 * ruft die Use Cases auf und gibt die neue Position wieder als Pixi-Point
 * zurück.
 */
export class PlayerController {
  private readonly options: PlayerControllerOptions
  private position: PlayerPosition | null = null

  constructor(options: PlayerControllerOptions) {
    this.options = options
  }

  movePlayer(point: Point, viewport: MapViewport): Point | null {
    const player = this.options.updatePlayerPositionUseCase.execute(
      viewport.screenToNormalized(point),
    )

    if (!player?.position) {
      return null
    }

    const { area, matchType } = this.options.findCalloutUseCase.execute(player)

    this.position = player.position
    this.options.onCalloutChange({ player, area, matchType })

    const screen = viewport.normalizedToScreen(player.position)

    return new Point(screen.x, screen.y)
  }

  getPosition(): PlayerPosition | null {
    return this.position
  }
}
