import type { Position } from '../../domain/valueObjects/Position'
import type { BotMoveContext } from './BotMoveContext'

/**
 * Positionsänderung eines Bots, die vom Client an den Server gesendet wird.
 */
export interface MoveBotMessage extends BotMoveContext {
  readonly position: Position
}
