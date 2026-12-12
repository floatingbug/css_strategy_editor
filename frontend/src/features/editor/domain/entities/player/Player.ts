import type { Position } from '../../valueObjects/Position'

/**
 * Der Spieler eines Strategie-Schritts. Die Position ist normalisiert und
 * kann bis zur ersten Platzierung noch leer sein.
 */
export class Player {
  position: Position | null

  constructor(
    readonly id: string,
    readonly mapId: string,
    position: Position | null = null,
  ) {
    this.position = position
  }

  moveTo(position: Position): void {
    this.position = position
  }
}
