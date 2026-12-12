import type { Position } from '../../domain/valueObjects/Position'

/**
 * Kontext, in dem eine Spielerposition bewegt wird.
 */
export interface PlayerMoveContext {
  readonly strategyId: string
  readonly stepId: string
  readonly playerId: string
}

/**
 * Positionsänderung, die vom Client an den Server gesendet wird.
 */
export interface MovePlayerMessage extends PlayerMoveContext {
  readonly position: Position
}
