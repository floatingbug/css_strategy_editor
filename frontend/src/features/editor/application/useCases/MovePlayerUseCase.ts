import type { Position } from '../../domain/valueObjects/Position'
import type { MovePlayerMessage } from '../models/MovePlayerMessage'
import type { PlayerMoveContext } from '../models/PlayerMoveContext'
import type { StrategyRealtimePort } from '../ports/StrategyRealtimePort'

const PREVIEW_INTERVAL_MS = 40

/**
 * Sendet Positionsänderungen über den Realtime-Port. Der Use Case verändert
 * bewusst keinen lokalen Spielerzustand; das übernimmt
 * `ApplyPlayerPositionUpdateUseCase` anhand der Server-Nachricht.
 */
export class MovePlayerUseCase {
  private lastPreviewAt = Number.NEGATIVE_INFINITY

  constructor(
    private readonly port: StrategyRealtimePort,
    private readonly context: PlayerMoveContext,
    private readonly now: () => number = () => Date.now(),
  ) {}

  /**
   * Sendet eine gedrosselte Vorschau. Gibt `false` zurück, wenn die
   * Mindestzeit seit der letzten Vorschau noch nicht erreicht ist.
   */
  preview(position: Position): boolean {
    const current = this.now()

    if (current - this.lastPreviewAt < PREVIEW_INTERVAL_MS) {
      return false
    }

    this.lastPreviewAt = current
    this.port.movePlayer(this.toMessage(position))

    return true
  }

  /**
   * Sendet die finale Position immer sofort.
   */
  commit(position: Position): void {
    this.lastPreviewAt = this.now()
    this.port.commitPlayerMove(this.toMessage(position))
  }

  private toMessage(position: Position): MovePlayerMessage {
    return {
      strategyId: this.context.strategyId,
      stepId: this.context.stepId,
      playerId: this.context.playerId,
      position,
    }
  }
}
