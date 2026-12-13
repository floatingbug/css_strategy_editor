import type { Position } from '../../domain/valueObjects/Position'
import type { PlayerCallout } from '../models/PlayerCallout'
import type { StrategyRealtimePort } from '../ports/StrategyRealtimePort'

/**
 * Fragt den Callout für eine Spielerposition beim Backend ab. Die Berechnung
 * findet ausschließlich serverseitig statt.
 */
export class RequestPlayerCalloutUseCase {
  constructor(
    private readonly port: StrategyRealtimePort,
    private readonly strategyId: string,
    private stepId: string,
  ) {}

  setStepId(stepId: string): void {
    this.stepId = stepId
  }

  execute(playerId: string, position: Position): Promise<PlayerCallout | null> {
    return this.port.requestPlayerCallout({
      strategyId: this.strategyId,
      stepId: this.stepId,
      playerId,
      position,
    })
  }
}
