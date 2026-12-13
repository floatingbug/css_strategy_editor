import type { Player } from '../../domain/entities/player/Player'
import { Position } from '../../domain/valueObjects/Position'
import type { PlayerMoveContext } from '../models/PlayerMoveContext'
import type { PlayerPositionChange } from '../models/PlayerPositionChange'
import type { PlayerPositionUpdatedMessage } from '../models/PlayerPositionUpdatedMessage'

/**
 * Übernimmt Server-Nachrichten in den lokalen Zustand des jeweiligen Spielers.
 * Nachrichten für andere Strategien, Schritte oder Spieler werden ignoriert.
 */
export class ApplyPlayerPositionUpdateUseCase {
  constructor(
    private readonly strategyId: string,
    private stepId: string,
  ) {}

  setStepId(stepId: string): void {
    this.stepId = stepId
  }

  matches(playerId: string, message: PlayerMoveContext): boolean {
    return (
      message.strategyId === this.strategyId &&
      message.stepId === this.stepId &&
      message.playerId === playerId
    )
  }

  execute(player: Player, message: PlayerPositionUpdatedMessage): PlayerPositionChange | null {
    if (!this.matches(player.id, message)) {
      return null
    }

    const position = new Position(message.position.x, message.position.y)

    player.moveTo(position)

    return {
      playerId: player.id,
      position,
      callout: message.callout,
      calloutMatchType: message.calloutMatchType,
    }
  }
}
