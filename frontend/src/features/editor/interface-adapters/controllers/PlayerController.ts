import { Point } from 'pixi.js'

import type { PlayerMoveRejectedMessage } from '../../application/models/PlayerMoveRejectedMessage'
import type { PlayerPositionChange } from '../../application/models/PlayerPositionChange'
import type { PlayerPositionUpdatedMessage } from '../../application/models/PlayerPositionUpdatedMessage'
import type { ApplyPlayerPositionUpdateUseCase } from '../../application/useCases/ApplyPlayerPositionUpdateUseCase'
import type { MovePlayerUseCase } from '../../application/useCases/MovePlayerUseCase'
import { Position } from '../../domain/valueObjects/Position'
import type { MapViewport } from '../../editor/pixi/MapViewport'

export interface PlayerControllerOptions {
  readonly movePlayerUseCase: MovePlayerUseCase
  readonly applyPlayerPositionUpdateUseCase: ApplyPlayerPositionUpdateUseCase
  readonly onPlayerPositionChange?: (change: PlayerPositionChange) => void
}

function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value))
}

/**
 * Interface-Adapter für genau einen Spieler. Er rechnet Pixi-Punkte in
 * normalisierte Positionen um, sendet Vorschau und Commit über den Use Case
 * und übernimmt Server-Nachrichten in den lokalen Zustand.
 */
export class PlayerController {
  private position: Position | null
  private confirmedPosition: Position | null

  constructor(private readonly options: PlayerControllerOptions) {
    this.position = options.applyPlayerPositionUpdateUseCase.player.position
    this.confirmedPosition = this.position
  }

  /**
   * Sendet eine gedrosselte Vorschau und liefert die normalisierte Position
   * für die optimistische Darstellung.
   */
  previewMove(point: Point, viewport: MapViewport): Position {
    const position = this.toNormalized(point, viewport)

    this.options.movePlayerUseCase.preview(position)

    return position
  }

  /**
   * Sendet die finale Position. Der lokale Zustand wird erst durch die
   * Server-Bestätigung aktualisiert.
   */
  commitMove(point: Point, viewport: MapViewport): void {
    this.options.movePlayerUseCase.commit(this.toNormalized(point, viewport))
  }

  applyPlayerPositionUpdate(message: PlayerPositionUpdatedMessage): PlayerPositionChange | null {
    const change = this.options.applyPlayerPositionUpdateUseCase.execute(message)

    if (!change) {
      return null
    }

    this.position = change.position

    if (message.confirmed) {
      this.confirmedPosition = change.position
      this.options.onPlayerPositionChange?.(change)
    }

    return change
  }

  applyPlayerMoveRejected(message: PlayerMoveRejectedMessage): Position | null {
    if (!this.options.applyPlayerPositionUpdateUseCase.matches(message)) {
      return this.position
    }

    const next = message.position ?? this.confirmedPosition

    this.position = next
    this.confirmedPosition = next

    return next
  }

  getPosition(): Position | null {
    return this.position
  }

  getConfirmedPosition(): Position | null {
    return this.confirmedPosition
  }

  private toNormalized(point: Point, viewport: MapViewport): Position {
    const normalized = viewport.screenToNormalized(point)

    return new Position(clamp01(normalized.x), clamp01(normalized.y))
  }
}
