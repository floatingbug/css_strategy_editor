import type { Position } from '../../domain/valueObjects/Position'
import type { MovePlayerMessage } from '../models/MovePlayerMessage'
import type { StrategyRealtimePort } from '../ports/StrategyRealtimePort'

const PREVIEW_INTERVAL_MS = 40

/**
 * Sendet Positionsänderungen über den Realtime-Port. Eine Instanz wird von
 * allen Spielern geteilt; die Drosselung wird pro `playerId` verwaltet.
 */
export class MovePlayerUseCase {
  private readonly lastPreviewAtByPlayerId = new Map<string, number>()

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
   * Mindestzeit für diesen Spieler noch nicht erreicht ist.
   */
  preview(playerId: string, position: Position): boolean {
    const current = this.now()
    const lastPreviewAt = this.lastPreviewAtByPlayerId.get(playerId) ?? Number.NEGATIVE_INFINITY

    if (current - lastPreviewAt < PREVIEW_INTERVAL_MS) {
      return false
    }

    this.lastPreviewAtByPlayerId.set(playerId, current)
    this.port.movePlayer(this.toMessage(playerId, position))

    return true
  }

  /**
   * Sendet die finale Position immer sofort.
   */
  commit(playerId: string, position: Position): void {
    this.lastPreviewAtByPlayerId.set(playerId, this.now())
    this.port.commitPlayerMove(this.toMessage(playerId, position))
  }

  private toMessage(playerId: string, position: Position): MovePlayerMessage {
    return {
      strategyId: this.strategyId,
      stepId: this.stepId,
      playerId,
      position,
    }
  }
}
