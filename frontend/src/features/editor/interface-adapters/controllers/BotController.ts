import { Point } from 'pixi.js'

import type { BotMoveRejectedMessage } from '../../application/models/BotMoveRejectedMessage'
import type { BotPositionChange } from '../../application/models/BotPositionChange'
import type { BotPositionUpdatedMessage } from '../../application/models/BotPositionUpdatedMessage'
import type { ApplyBotPositionUpdateUseCase } from '../../application/useCases/ApplyBotPositionUpdateUseCase'
import type { MoveBotUseCase } from '../../application/useCases/MoveBotUseCase'
import type { RequestBotCalloutUseCase } from '../../application/useCases/RequestBotCalloutUseCase'
import type { Bot } from '../../domain/entities/strategy/Bot'
import { Position } from '../../domain/valueObjects/Position'
import type { MapViewport } from '../../canvas/pixi/MapViewport'

export interface BotControllerOptions {
  readonly bot: Bot
  readonly moveBotUseCase: MoveBotUseCase
  readonly applyBotPositionUpdateUseCase: ApplyBotPositionUpdateUseCase
  readonly requestBotCalloutUseCase: RequestBotCalloutUseCase
  readonly onBotPositionChange?: (change: BotPositionChange) => void
}

function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value))
}

/**
 * Interface-Adapter für genau einen Bot. Er rechnet Pixi-Punkte in
 * normalisierte Positionen um, sendet Vorschau und Commit über die geteilten
 * Use Cases und übernimmt Server-Nachrichten für seinen Bot.
 */
export class BotController {
  private position: Position | null
  private confirmedPosition: Position | null

  constructor(private readonly options: BotControllerOptions) {
    this.position = null
    this.confirmedPosition = null
  }

  get botId(): string {
    return this.options.bot.id
  }

  get botName(): string {
    return this.options.bot.name
  }

  /**
   * Setzt die Position aus dem aktuell angezeigten Schritt. Die Position wird
   * gleichzeitig als bestätigt übernommen, damit Ablehnungen korrekt
   * zurückfallen.
   */
  applyStepPosition(position: Position | null): void {
    this.position = position
    this.confirmedPosition = position
  }

  /**
   * Sendet eine gedrosselte Vorschau und liefert die normalisierte Position
   * für die optimistische Darstellung.
   */
  previewMove(point: Point, viewport: MapViewport): Position {
    const position = this.toNormalized(point, viewport)

    this.options.moveBotUseCase.preview(this.botId, position)

    return position
  }

  /**
   * Sendet die finale Position. Der lokale Zustand wird erst durch die
   * Server-Bestätigung aktualisiert.
   */
  commitMove(point: Point, viewport: MapViewport): void {
    this.options.moveBotUseCase.commit(this.botId, this.toNormalized(point, viewport))
  }

  applyBotPositionUpdate(message: BotPositionUpdatedMessage): BotPositionChange | null {
    const change = this.options.applyBotPositionUpdateUseCase.execute(this.botId, message)

    if (!change) {
      return null
    }

    this.position = change.position

    if (message.confirmed) {
      this.confirmedPosition = change.position
      this.options.onBotPositionChange?.(change)
    }

    return change
  }

  applyBotMoveRejected(message: BotMoveRejectedMessage): Position | null {
    if (!this.options.applyBotPositionUpdateUseCase.matches(this.botId, message)) {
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

    this.options.onBotPositionChange?.({
      botId: this.botId,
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

    const callout = await this.options.requestBotCalloutUseCase.execute(this.botId, position)

    if (!callout || this.position !== position) {
      return
    }

    this.options.onBotPositionChange?.({
      botId: this.botId,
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
