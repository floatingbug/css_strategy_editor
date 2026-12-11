import { Position } from './Position'

/**
 * Normalisierte Position eines bestimmten Spielers. `playerId` ordnet die
 * Position eindeutig einem Spieler zu.
 */
export class PlayerPosition extends Position {
  constructor(
    readonly playerId: string,
    x: number,
    y: number,
  ) {
    super(x, y)
  }
}
