import type { Position } from '../../domain/valueObjects/Position'

/**
 * Nachricht vom Server, wenn eine Bot-Bewegung nicht übernommen wurde.
 * `position` ist die aktuelle verbindliche Position, sofern bekannt.
 */
export interface BotMoveRejectedMessage {
  readonly strategyId: string
  readonly stepId: string
  readonly botId: string
  readonly position: Position | null
  readonly reason: string
}
