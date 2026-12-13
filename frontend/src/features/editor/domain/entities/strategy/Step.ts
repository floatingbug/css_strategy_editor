import type { BotPosition } from '../../valueObjects/BotPosition'
import type { PlayerAction } from '../../valueObjects/PlayerAction'
import type { PlayerPosition } from '../../valueObjects/PlayerPosition'
import type { Utility } from '../../valueObjects/Utility'
import type { BotState } from './BotState'
import type { PlayerState } from './PlayerState'

/**
 * Ein Strategie-Schritt mit Positionen, Spielerzuständen, platzierten
 * Utilities und den Actions zwischen diesem und dem nächsten Schritt.
 */
export class Step {
  constructor(
    readonly id: string,
    readonly name: string,
    readonly order: number,
    readonly playerPositions: PlayerPosition[] = [],
    readonly botPositions: BotPosition[] = [],
    readonly utilities: Utility[] = [],
    readonly playerStates: readonly PlayerState[] = [],
    readonly botStates: readonly BotState[] = [],
    readonly actions: readonly PlayerAction[] = [],
  ) {}
}
