import type { Position } from './Position'

/**
 * Position eines Bots innerhalb eines Strategie-Schritts. `null` bedeutet, dass
 * der Bot in diesem Schritt noch nicht platziert wurde.
 */
export class BotPosition {
  constructor(
    readonly botId: string,
    readonly position: Position | null,
  ) {}
}
