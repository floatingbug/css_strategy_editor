import type { CalloutMatchType } from './CalloutMatchType'
import type { MoveBotMessage } from './MoveBotMessage'

/**
 * Nachricht vom Server: bestätigte oder vorläufige Bot-Position samt Callout.
 */
export interface BotPositionUpdatedMessage extends MoveBotMessage {
  readonly callout: string | null
  readonly calloutMatchType: CalloutMatchType | null
  readonly confirmed: boolean
}
