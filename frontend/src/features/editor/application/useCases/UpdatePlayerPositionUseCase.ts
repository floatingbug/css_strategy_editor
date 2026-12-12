import type { Player } from '../../domain/entities/player/Player'
import { Position } from '../../domain/valueObjects/Position'

export interface UpdatePlayerPositionInput {
  readonly x: number
  readonly y: number
}

/**
 * Verschiebt den Spieler auf die normalisierte Position. Die Prüfung der
 * Position übernimmt der Server.
 */
export class UpdatePlayerPositionUseCase {
  constructor(private readonly player: Player) {}

  execute(input: UpdatePlayerPositionInput): Player {
    const position = new Position(input.x, input.y)

    this.player.moveTo(position)

    return this.player
  }
}
