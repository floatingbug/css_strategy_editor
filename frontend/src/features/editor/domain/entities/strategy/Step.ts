import type { PlayerPosition } from '../../valueObjects/PlayerPosition'

/**
 * Ein Strategie-Schritt mit einer festen ID und den Spielerpositionen
 * dieses Schritts.
 */
export class Step {
  constructor(
    readonly id: string,
    readonly playerPositions: PlayerPosition[] = [],
  ) {}
}
