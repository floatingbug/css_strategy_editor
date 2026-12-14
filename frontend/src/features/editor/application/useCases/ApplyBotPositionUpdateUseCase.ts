import { Position } from '../../domain/valueObjects/Position'
import type { BotMoveContext } from '../models/BotMoveContext'
import type { BotPositionChange } from '../models/BotPositionChange'
import type { BotPositionUpdatedMessage } from '../models/BotPositionUpdatedMessage'

/**
 * Übernimmt Server-Nachrichten in den lokalen Zustand des jeweiligen Bots.
 * Nachrichten für andere Strategien, Schritte oder Bots werden ignoriert.
 */
export class ApplyBotPositionUpdateUseCase {
  constructor(
    private readonly strategyId: string,
    private stepId: string,
  ) {}

  setStepId(stepId: string): void {
    this.stepId = stepId
  }

  matches(botId: string, message: BotMoveContext): boolean {
    return (
      message.strategyId === this.strategyId &&
      message.stepId === this.stepId &&
      message.botId === botId
    )
  }

  execute(botId: string, message: BotPositionUpdatedMessage): BotPositionChange | null {
    if (!this.matches(botId, message)) {
      return null
    }

    return {
      botId: message.botId,
      position: new Position(message.position.x, message.position.y),
      callout: message.callout,
      calloutMatchType: message.calloutMatchType,
    }
  }
}
