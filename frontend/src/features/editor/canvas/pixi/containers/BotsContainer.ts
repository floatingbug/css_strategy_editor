import { Container } from 'pixi.js'
import type { DestroyOptions, Point } from 'pixi.js'

import type { BotPositionChange } from '../../../application/models/BotPositionChange'
import type { Bot } from '../../../domain/entities/strategy/Bot'
import type { Step } from '../../../domain/entities/strategy/Step'
import { BotController } from '../../../interface-adapters/controllers/BotController'
import type { MapViewport } from '../MapViewport'
import { BotContainer } from './BotContainer'

export interface BotsContainerOptions {
  readonly bots: readonly Bot[]
  readonly onBotPositionCommit?: (change: BotPositionChange) => void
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
        onBotPositionCommit: options.onBotPositionCommit,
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

  applyStep(step: Step | null): void {
    for (const [botId, controller] of this.controllers) {
      const position =
        (step?.botPositions ?? []).find((entry) => entry.botId === botId)?.position ?? null

      controller.applyStepPosition(position)
      this.containers.get(botId)?.showPosition(position)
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
