import type { Position } from './Position'

/**
 * Position eines Bots innerhalb eines Strategie-Schritts.
 */
export class BotPosition {
  constructor(
    readonly botId: string,
    readonly position: Position,
  ) {}
}
