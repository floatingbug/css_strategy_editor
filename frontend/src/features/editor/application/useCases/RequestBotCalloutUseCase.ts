import type { Position } from '../../domain/valueObjects/Position'
import type { BotCallout } from '../models/BotCallout'
import type { StrategyRealtimePort } from '../ports/StrategyRealtimePort'

/**
 * Fragt den Callout für eine Bot-Position beim Backend ab. Die Berechnung
 * findet ausschließlich serverseitig statt.
 */
export class RequestBotCalloutUseCase {
  constructor(
    private readonly port: StrategyRealtimePort,
    private readonly strategyId: string,
    private stepId: string,
  ) {}

  setStepId(stepId: string): void {
    this.stepId = stepId
  }

  execute(botId: string, position: Position): Promise<BotCallout | null> {
    return this.port.requestBotCallout({
      strategyId: this.strategyId,
      stepId: this.stepId,
      botId,
      position,
    })
  }
}
