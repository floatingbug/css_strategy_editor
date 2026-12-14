import type { Position } from '../../domain/valueObjects/Position'
import type { CalloutMatchType } from './CalloutMatchType'

/**
 * Ergebnis einer Bot-Bewegung für die Darstellung. Der Callout stammt aus der
 * Server-Nachricht.
 */
export interface BotPositionChange {
  readonly botId: string
  readonly position: Position
  readonly callout: string | null
  readonly calloutMatchType: CalloutMatchType | null
}
