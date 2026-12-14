import { Point } from 'pixi.js'

import type { BotPositionChange } from '../../application/models/BotPositionChange'
import type { Bot } from '../../domain/entities/strategy/Bot'
import { Position } from '../../domain/valueObjects/Position'
import type { MapViewport } from '../../canvas/pixi/MapViewport'

export interface BotControllerOptions {
  readonly bot: Bot
  readonly onBotPositionCommit?: (change: BotPositionChange) => void
}

function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value))
}

/**
 * Interface-Adapter für genau einen Bot. Er rechnet Pixi-Punkte in
 * normalisierte Positionen um und meldet die finale Position an den Editor,
 * der sie über die HTTP-API speichert.
 */
export class BotController {
  private position: Position | null

  constructor(private readonly options: BotControllerOptions) {
    this.position = null
  }

  get botId(): string {
    return this.options.bot.id
  }

  get botName(): string {
    return this.options.bot.name
  }

  applyStepPosition(position: Position | null): void {
    this.position = position
  }

  getPosition(): Position | null {
    return this.position
  }

  /**
   * Rechnet einen Pixi-Punkt in eine normalisierte, geklemmte Position um.
   */
  toNormalized(point: Point, viewport: MapViewport): Position {
    const normalized = viewport.screenToNormalized(point)

    return new Position(clamp01(normalized.x), clamp01(normalized.y))
  }

  /**
   * Übernimmt die finale Position optimistisch und meldet sie dem Editor.
   */
  commit(position: Position): void {
    this.position = position
    this.options.onBotPositionCommit?.({ botId: this.botId, position })
  }
}
