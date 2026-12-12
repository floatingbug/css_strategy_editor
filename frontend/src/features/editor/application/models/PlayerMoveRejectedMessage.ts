import type { Position } from '../../domain/valueObjects/Position'

/**
 * Nachricht vom Server, wenn eine Positionsänderung nicht übernommen wurde.
 * `position` ist die aktuelle verbindliche Position, sofern bekannt.
 */
export interface PlayerMoveRejectedMessage {
  readonly strategyId: string
  readonly stepId: string
  readonly playerId: string
  readonly position: Position | null
  readonly reason: string
}
