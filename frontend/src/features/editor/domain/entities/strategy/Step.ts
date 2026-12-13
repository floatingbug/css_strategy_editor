import type { BotPosition } from '../../valueObjects/BotPosition'
import type { PlayerPosition } from '../../valueObjects/PlayerPosition'
import type { Utility } from '../../valueObjects/Utility'

/**
 * Ein Strategie-Schritt mit Positionen für Spieler und Bots sowie Utilities.
 */
export class Step {
  constructor(
    readonly id: string,
    readonly name: string,
    readonly order: number,
    readonly playerPositions: PlayerPosition[] = [],
    readonly botPositions: BotPosition[] = [],
    readonly utilities: Utility[] = [],
  ) {}
}
