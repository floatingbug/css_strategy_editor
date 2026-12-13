import type { Position } from './Position'

/**
 * Position eines Spielers innerhalb eines Strategie-Schritts.
 */
export class PlayerPosition {
  constructor(
    readonly playerId: string,
    public position: Position | null,
  ) {}
}
