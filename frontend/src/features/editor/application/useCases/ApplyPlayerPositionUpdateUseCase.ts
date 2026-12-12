import type { Player } from '../../domain/entities/player/Player'
import { Position } from '../../domain/valueObjects/Position'
import type { PlayerMoveContext } from '../models/MovePlayerMessage'
import type { PlayerPositionChange } from '../models/PlayerPositionChange'
import type { PlayerPositionUpdatedMessage } from '../models/PlayerPositionUpdatedMessage'

/**
 * Übernimmt eine Server-Nachricht in den lokalen Spielerzustand. Nachrichten
 * für andere Strategien, Schritte oder Spieler werden ignoriert.
 */
export class ApplyPlayerPositionUpdateUseCase {
  constructor(
    readonly player: Player,
    private readonly context: PlayerMoveContext,
  ) {}

  matches(message: PlayerMoveContext): boolean {
    return (
      message.strategyId === this.context.strategyId &&
      message.stepId === this.context.stepId &&
      message.playerId === this.player.id
    )
  }

  execute(message: PlayerPositionUpdatedMessage): PlayerPositionChange | null {
    if (!this.matches(message)) {
      return null
    }

    const position = new Position(message.position.x, message.position.y)

    this.player.moveTo(position)

    return {
      playerId: this.player.id,
      position,
      callout: message.callout,
      calloutMatchType: message.calloutMatchType,
    }
  }
}
