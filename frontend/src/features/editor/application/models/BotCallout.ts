import type { CalloutMatchType } from './CalloutMatchType'

/**
 * Vom Backend berechneter Callout für eine Bot-Position.
 */
export interface BotCallout {
  readonly strategyId: string
  readonly stepId: string
  readonly botId: string
  readonly callout: string | null
  readonly calloutMatchType: CalloutMatchType | null
}
