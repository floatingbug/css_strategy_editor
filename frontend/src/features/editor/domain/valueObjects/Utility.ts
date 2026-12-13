import type { Position } from './Position'

export type UtilityType = 'smoke' | 'flash' | 'molotov' | 'he'

/**
 * Ein Utility-Wurf innerhalb eines Strategie-Schritts mit Zielposition und
 * optionalem Werfer.
 */
export class Utility {
  constructor(
    readonly id: string,
    readonly type: UtilityType,
    readonly position: Position,
    readonly playerId: string | null = null,
  ) {}
}
