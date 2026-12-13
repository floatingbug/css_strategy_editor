import { Point } from 'pixi.js'

import type { PlayerMoveRejectedMessage } from '../../application/models/PlayerMoveRejectedMessage'
import type { PlayerPositionChange } from '../../application/models/PlayerPositionChange'
import type { PlayerPositionUpdatedMessage } from '../../application/models/PlayerPositionUpdatedMessage'
import type { ApplyPlayerPositionUpdateUseCase } from '../../application/useCases/ApplyPlayerPositionUpdateUseCase'
import type { MovePlayerUseCase } from '../../application/useCases/MovePlayerUseCase'
import type { RequestPlayerCalloutUseCase } from '../../application/useCases/RequestPlayerCalloutUseCase'
import type { Player } from '../../domain/entities/player/Player'
import { Position } from '../../domain/valueObjects/Position'
import type { MapViewport } from '../../canvas/pixi/MapViewport'

export interface PlayerControllerOptions {
  readonly player: Player
  readonly movePlayerUseCase: MovePlayerUseCase
  readonly applyPlayerPositionUpdateUseCase: ApplyPlayerPositionUpdateUseCase
  readonly requestPlayerCalloutUseCase: RequestPlayerCalloutUseCase
  readonly onPlayerPositionChange?: (change: PlayerPositionChange) => void
}

function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value))
}

/**
 * Interface-Adapter für genau einen Spieler. Er rechnet Pixi-Punkte in
 * normalisierte Positionen um, sendet Vorschau und Commit über die geteilten
 * Use Cases und übernimmt Server-Nachrichten für seinen Spieler.
 */
export class PlayerController {
  private position: Position | null
  private confirmedPosition: Position | null

  constructor(private readonly options: PlayerControllerOptions) {
    this.position = options.player.position
    this.confirmedPosition = this.position
  }

  get playerId(): string {
    return this.options.player.id
  }

  get playerName(): string {
    return this.options.player.name
  }

  get playerColor(): string {
    return this.options.player.color
  }

  /**
   * Setzt die Position aus dem aktuell angezeigten Schritt. Die Position wird
   * gleichzeitig als bestätigt übernommen, damit Ablehnungen korrekt
   * zurückfallen.
   */
  applyStepPosition(position: Position | null): void {
    this.position = position
    this.confirmedPosition = position
    this.options.player.position = position
  }

  /**
   * Sendet eine gedrosselte Vorschau und liefert die normalisierte Position
   * für die optimistische Darstellung.
   */
  previewMove(point: Point, viewport: MapViewport): Position {
    const position = this.toNormalized(point, viewport)

    this.options.movePlayerUseCase.preview(this.playerId, position)

    return position
  }

  /**
   * Sendet die finale Position. Der lokale Zustand wird erst durch die
   * Server-Bestätigung aktualisiert.
   */
  commitMove(point: Point, viewport: MapViewport): void {
    this.options.movePlayerUseCase.commit(this.playerId, this.toNormalized(point, viewport))
  }

  applyPlayerPositionUpdate(message: PlayerPositionUpdatedMessage): PlayerPositionChange | null {
    const change = this.options.applyPlayerPositionUpdateUseCase.execute(
      this.options.player,
      message,
    )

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
    if (!this.options.applyPlayerPositionUpdateUseCase.matches(this.playerId, message)) {
      return this.position
    }

    const next = message.position ?? this.confirmedPosition

    this.position = next
    this.confirmedPosition = next

    return next
  }

  emitInitialPosition(): void {
    if (!this.position) {
      return
    }

    this.options.onPlayerPositionChange?.({
      playerId: this.playerId,
      position: this.position,
      callout: null,
      calloutMatchType: null,
    })
  }

  async requestInitialCallout(): Promise<void> {
    const position = this.position

    if (!position) {
      return
    }

    const callout = await this.options.requestPlayerCalloutUseCase.execute(this.playerId, position)

    if (!callout || this.position !== position) {
      return
    }

    this.options.onPlayerPositionChange?.({
      playerId: this.playerId,
      position,
      callout: callout.callout,
      calloutMatchType: callout.calloutMatchType,
    })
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
