import type { Position } from '../../domain/valueObjects/Position'

/**
 * Lokale Positionsänderung eines Spielers. Der Callout kommt vom Server und
 * ist lokal zunächst `null`.
 */
export interface PlayerPositionChange {
  readonly playerId: string
  readonly position: Position
  readonly callout: string | null
}
