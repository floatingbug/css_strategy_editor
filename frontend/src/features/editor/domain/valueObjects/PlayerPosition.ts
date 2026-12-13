import type { Position } from './Position'

/**
 * Position eines Spielers innerhalb eines Strategie-Schritts.
 */
export class PlayerPosition {
  constructor(
    readonly playerId: string,
    readonly position: Position | null,
  ) {}
}
