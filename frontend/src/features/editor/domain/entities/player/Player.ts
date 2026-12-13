import type { Position } from '../../valueObjects/Position'
import { DEFAULT_PLAYER_COLOR } from '../../valueObjects/PlayerColor'

/**
 * Der Spieler eines Strategie-Schritts. Die Position ist normalisiert und
 * kann bis zur ersten Platzierung noch leer sein.
 */
export class Player {
  position: Position | null

  constructor(
    readonly id: string,
    readonly name: string,
    readonly mapId: string,
    position: Position | null = null,
    readonly color: string = DEFAULT_PLAYER_COLOR,
  ) {
    this.position = position
  }

  moveTo(position: Position): void {
    this.position = position
  }
}
