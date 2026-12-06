import type { MapArea } from '../../domain/entities/MapArea'
import type { Player } from '../../domain/entities/Player'

/**
 * Ergebnis einer Spielerpositions-Aktualisierung. `exact` bedeutet, dass die
 * Position in einem Callout-Polygon liegt. `nearest` ist der Fallback auf den
 * nächstgelegenen Callout.
 */
export interface PlayerCalloutState {
  readonly player: Player
  readonly area: MapArea | null
  readonly matchType: 'exact' | 'nearest'
}
