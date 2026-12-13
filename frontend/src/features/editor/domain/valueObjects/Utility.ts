import type { Position } from './Position'

export type UtilityType = 'smoke' | 'flashbang' | 'he' | 'molotov' | 'incendiary' | 'decoy'

/**
 * Eine auf der Map platzierte Utility innerhalb eines Strategie-Schritts.
 * Nicht zu verwechseln mit dem Utility-Inventar eines Spielerzustands.
 */
export class Utility {
  constructor(
    readonly id: string,
    readonly type: UtilityType,
    readonly position: Position,
    readonly playerId: string | null = null,
    readonly landingPosition?: Position,
  ) {}
}
