import type { CalloutMatchType } from './CalloutMatchType'
import type { Position } from '../../domain/valueObjects/Position'

/**
 * Lokale Positionsänderung eines Spielers. Der Callout kommt vom Server.
 */
export interface PlayerPositionChange {
  readonly playerId: string
  readonly position: Position
  readonly callout: string | null
  readonly calloutMatchType: CalloutMatchType | null
}
