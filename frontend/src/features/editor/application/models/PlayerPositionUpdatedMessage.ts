import type { MovePlayerMessage } from './MovePlayerMessage'

/**
 * Nachricht vom Server: bestätigte oder vorläufige Änderung von Position und
 * Callout.
 */
export interface PlayerPositionUpdatedMessage extends MovePlayerMessage {
  readonly callout: string | null
  readonly confirmed: boolean
}
