import type { CalloutMatchType } from './CalloutMatchType'
import type { MovePlayerMessage } from './MovePlayerMessage'

/**
 * Nachricht vom Server: bestätigte oder vorläufige Änderung von Position und
 * Callout.
 */
export interface PlayerPositionUpdatedMessage extends MovePlayerMessage {
  readonly callout: string | null
  readonly calloutMatchType: CalloutMatchType | null
  readonly confirmed: boolean
}
