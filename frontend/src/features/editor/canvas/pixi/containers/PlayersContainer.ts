import { Container } from 'pixi.js'
import type { DestroyOptions, Point } from 'pixi.js'

import type { PlayerPositionChange } from '../../../application/models/PlayerPositionChange'
import type { PlayerPositionUpdatedMessage } from '../../../application/models/PlayerPositionUpdatedMessage'
import type { PlayerMoveRejectedMessage } from '../../../application/models/PlayerMoveRejectedMessage'
import type { ApplyPlayerPositionUpdateUseCase } from '../../../application/useCases/ApplyPlayerPositionUpdateUseCase'
import type { MovePlayerUseCase } from '../../../application/useCases/MovePlayerUseCase'
import type { RequestPlayerCalloutUseCase } from '../../../application/useCases/RequestPlayerCalloutUseCase'
import type { Player } from '../../../domain/entities/player/Player'
import type { Step } from '../../../domain/entities/strategy/Step'
import type { Position } from '../../../domain/valueObjects/Position'
import { PlayerController } from '../../../interface-adapters/controllers/PlayerController'
import type { MapViewport } from '../MapViewport'
import { PlayerContainer } from './PlayerContainer'

export interface PlayersContainerOptions {
  readonly players: readonly Player[]
  readonly movePlayerUseCase: MovePlayerUseCase
  readonly applyPlayerPositionUpdateUseCase: ApplyPlayerPositionUpdateUseCase
  readonly requestPlayerCalloutUseCase: RequestPlayerCalloutUseCase
  readonly onPlayerPositionChange?: (change: PlayerPositionChange) => void
  readonly onPlayerSelect?: (playerId: string) => void
}

/**
 * Erzeugt und hält alle Spieler-Container einer Map. Für jeden Player wird
 * ein eigener Controller und ein eigener Pixi-Container angelegt.
 */
export class PlayersContainer extends Container {
  private readonly controllers = new Map<string, PlayerController>()
  private readonly containers = new Map<string, PlayerContainer>()

  constructor(options: PlayersContainerOptions) {
    super()

    for (const player of options.players) {
      const controller = new PlayerController({
        player,
        movePlayerUseCase: options.movePlayerUseCase,
        applyPlayerPositionUpdateUseCase: options.applyPlayerPositionUpdateUseCase,
        requestPlayerCalloutUseCase: options.requestPlayerCalloutUseCase,
        onPlayerPositionChange: options.onPlayerPositionChange,
      })
      const playerContainer = new PlayerContainer(controller, () => {
        options.onPlayerSelect?.(player.id)
      })

      this.controllers.set(player.id, controller)
      this.containers.set(player.id, playerContainer)
      this.addChild(playerContainer)
    }
  }

  get all(): readonly PlayerContainer[] {
    return [...this.containers.values()]
  }

  get hasUnplacedPlayer(): boolean {
    return this.all.some((container) => !container.isPlaced)
  }

  layout(viewport: MapViewport): void {
    for (const container of this.containers.values()) {
      container.layout(viewport)
    }
  }

  placeAt(point: Point): void {
    const container = this.all.find((entry) => !entry.isPlaced)

    container?.placeAt(point)
  }

  applyPositionUpdate(message: PlayerPositionUpdatedMessage): void {
    const controller = this.controllers.get(message.playerId)
    const container = this.containers.get(message.playerId)

    if (!controller || !container) {
      return
    }

    const change = controller.applyPlayerPositionUpdate(message)

    if (change) {
      container.showPosition(change.position)
    }
  }

  applyMoveRejected(message: PlayerMoveRejectedMessage): void {
    const controller = this.controllers.get(message.playerId)
    const container = this.containers.get(message.playerId)

    if (!controller || !container) {
      return
    }

    container.showPosition(controller.applyPlayerMoveRejected(message))
  }

  setPlayerColor(playerId: string, color: string): void {
    this.containers.get(playerId)?.setColor(color)
  }

  /**
   * Übernimmt die Positionen eines Schritts. Spieler ohne gespeicherte
   * Position werden zyklisch auf den Spawn-Punkten der Seite angezeigt, damit
   * die Marker bei jedem Step-Wechsel sichtbar bleiben. Die Spawn-Position
   * bleibt eine reine Anzeige und wird nicht persistiert.
   */
  applyStep(step: Step | null, spawnPoints: readonly Position[] = []): void {
    let spawnSlot = 0

    for (const [playerId, controller] of this.controllers) {
      const stored =
        (step?.playerPositions ?? []).find((entry) => entry.playerId === playerId)?.position ?? null

      let position = stored

      if (!position && step && spawnPoints.length > 0) {
        const spawn = spawnPoints[spawnSlot % spawnPoints.length]

        if (spawn) {
          position = spawn
          spawnSlot += 1
        }
      }

      controller.applyStepPosition(position)
      this.containers.get(playerId)?.showPosition(position)
    }
  }

  emitInitialPositions(): void {
    for (const controller of this.controllers.values()) {
      controller.emitInitialPosition()
    }
  }

  requestInitialCallouts(): void {
    for (const controller of this.controllers.values()) {
      void controller.requestInitialCallout()
    }
  }

  override destroy(options?: DestroyOptions): void {
    for (const container of this.containers.values()) {
      container.destroy()
    }

    this.controllers.clear()
    this.containers.clear()
    super.destroy({ children: false })
  }
}
