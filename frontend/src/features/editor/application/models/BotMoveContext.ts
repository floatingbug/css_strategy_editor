/**
 * Identifiziert eine Bot-Bewegung innerhalb einer Strategie und eines Schritts.
 */
export interface BotMoveContext {
  readonly strategyId: string
  readonly stepId: string
  readonly botId: string
}
