import { Container } from 'pixi.js'
import type { DestroyOptions, Point } from 'pixi.js'

import type { BotMoveRejectedMessage } from '../../../application/models/BotMoveRejectedMessage'
import type { BotPositionChange } from '../../../application/models/BotPositionChange'
import type { BotPositionUpdatedMessage } from '../../../application/models/BotPositionUpdatedMessage'
import type { ApplyBotPositionUpdateUseCase } from '../../../application/useCases/ApplyBotPositionUpdateUseCase'
import type { MoveBotUseCase } from '../../../application/useCases/MoveBotUseCase'
import type { RequestBotCalloutUseCase } from '../../../application/useCases/RequestBotCalloutUseCase'
import type { Bot } from '../../../domain/entities/strategy/Bot'
import type { Step } from '../../../domain/entities/strategy/Step'
import type { Position } from '../../../domain/valueObjects/Position'
import { BotController } from '../../../interface-adapters/controllers/BotController'
import type { MapViewport } from '../MapViewport'
import { BotContainer } from './BotContainer'

export interface BotsContainerOptions {
  readonly bots: readonly Bot[]
  readonly moveBotUseCase: MoveBotUseCase
  readonly applyBotPositionUpdateUseCase: ApplyBotPositionUpdateUseCase
  readonly requestBotCalloutUseCase: RequestBotCalloutUseCase
  readonly onBotPositionChange?: (change: BotPositionChange) => void
}

/**
 * Erzeugt und hält alle Bot-Container einer Map. Für jeden Bot wird ein eigener
 * Controller und ein eigener Pixi-Container angelegt.
 */
export class BotsContainer extends Container {
  private readonly controllers = new Map<string, BotController>()
  private readonly containers = new Map<string, BotContainer>()

  constructor(options: BotsContainerOptions) {
    super()

    for (const bot of options.bots) {
      const controller = new BotController({
        bot,
        moveBotUseCase: options.moveBotUseCase,
        applyBotPositionUpdateUseCase: options.applyBotPositionUpdateUseCase,
        requestBotCalloutUseCase: options.requestBotCalloutUseCase,
        onBotPositionChange: options.onBotPositionChange,
      })
      const botContainer = new BotContainer(controller)

      this.controllers.set(bot.id, controller)
      this.containers.set(bot.id, botContainer)
      this.addChild(botContainer)
    }
  }

  get all(): readonly BotContainer[] {
    return [...this.containers.values()]
  }

  get hasUnplacedBot(): boolean {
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

  applyPositionUpdate(message: BotPositionUpdatedMessage): void {
    const controller = this.controllers.get(message.botId)
    const container = this.containers.get(message.botId)

    if (!controller || !container) {
      return
    }

    const change = controller.applyBotPositionUpdate(message)

    if (change) {
      container.showPosition(change.position)
    }
  }

  applyMoveRejected(message: BotMoveRejectedMessage): void {
    const controller = this.controllers.get(message.botId)
    const container = this.containers.get(message.botId)

    if (!controller || !container) {
      return
    }

    container.showPosition(controller.applyBotMoveRejected(message))
  }

  /**
   * Übernimmt die Positionen eines Schritts. Bots ohne gespeicherte Position
   * werden zyklisch auf den Spawn-Punkten der Gegenseite angezeigt, damit die
   * Marker sichtbar bleiben. Die Spawn-Position ist reine Anzeige und wird
   * nicht persistiert.
   */
  applyStep(step: Step | null, spawnPoints: readonly Position[] = []): void {
    let spawnSlot = 0

    for (const [botId, controller] of this.controllers) {
      const stored =
        (step?.botPositions ?? []).find((entry) => entry.botId === botId)?.position ?? null

      let position = stored

      if (!position && step && spawnPoints.length > 0) {
        const spawn = spawnPoints[spawnSlot % spawnPoints.length]

        if (spawn) {
          position = spawn
          spawnSlot += 1
        }
      }

      controller.applyStepPosition(position)
      this.containers.get(botId)?.showPosition(position)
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
