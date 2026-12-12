import type { Position } from '../../domain/valueObjects/Position'
import type { PlayerMoveContext } from './PlayerMoveContext'

/**
 * Positionsänderung, die vom Client an den Server gesendet wird.
 */
export interface MovePlayerMessage extends PlayerMoveContext {
  readonly position: Position
}
