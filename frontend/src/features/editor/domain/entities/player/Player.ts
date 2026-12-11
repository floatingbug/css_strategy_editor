import type { PlayerPosition } from '../../valueObjects/PlayerPosition'

/**
 * Der Spieler eines Strategie-Schritts. Die Position ist normalisiert und
 * kann bis zur ersten Platzierung noch leer sein.
 */
export class Player {
  position: PlayerPosition | null

  constructor(
    readonly id: string,
    readonly mapId: string,
    position: PlayerPosition | null = null,
  ) {
    this.position = position
  }

  moveTo(position: PlayerPosition): void {
    this.position = position
  }
}
