/**
 * Kontext, in dem eine Spielerposition bewegt wird.
 */
export interface PlayerMoveContext {
  readonly strategyId: string
  readonly stepId: string
  readonly playerId: string
}
