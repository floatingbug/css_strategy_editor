import type { Position } from '../../domain/valueObjects/Position'

/**
 * Nachricht vom Server: nur die bestätigte Änderung von Position und Callout.
 */
export interface PlayerPositionUpdatedMessage {
  readonly strategyId: string
  readonly stepId: string
  readonly playerId: string
  readonly position: Position
  readonly callout: string | null
}
