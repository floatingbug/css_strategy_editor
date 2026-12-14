import type { Position } from '../../domain/valueObjects/Position'
import type { MoveBotMessage } from '../models/MoveBotMessage'
import type { StrategyRealtimePort } from '../ports/StrategyRealtimePort'

const PREVIEW_INTERVAL_MS = 40

/**
 * Sendet Bot-Bewegungen über den Realtime-Port. Eine Instanz wird von allen
 * Bots geteilt; die Drosselung wird pro `botId` verwaltet.
 */
export class MoveBotUseCase {
  private readonly lastPreviewAtByBotId = new Map<string, number>()

  constructor(
    private readonly port: StrategyRealtimePort,
    private readonly strategyId: string,
    private stepId: string,
    private readonly now: () => number = () => Date.now(),
  ) {}

  setStepId(stepId: string): void {
    this.stepId = stepId
  }

  /**
   * Sendet eine gedrosselte Vorschau. Gibt `false` zurück, wenn die
   * Mindestzeit für diesen Bot noch nicht erreicht ist.
   */
  preview(botId: string, position: Position): boolean {
    const current = this.now()
    const lastPreviewAt = this.lastPreviewAtByBotId.get(botId) ?? Number.NEGATIVE_INFINITY

    if (current - lastPreviewAt < PREVIEW_INTERVAL_MS) {
      return false
    }

    this.lastPreviewAtByBotId.set(botId, current)
    this.port.moveBot(this.toMessage(botId, position))

    return true
  }

  /**
   * Sendet die finale Position immer sofort.
   */
  commit(botId: string, position: Position): void {
    this.lastPreviewAtByBotId.set(botId, this.now())
    this.port.commitBotMove(this.toMessage(botId, position))
  }

  private toMessage(botId: string, position: Position): MoveBotMessage {
    return {
      strategyId: this.strategyId,
      stepId: this.stepId,
      botId,
      position,
    }
  }
}
