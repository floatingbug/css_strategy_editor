import type { CalloutMatchType } from './CalloutMatchType'

/**
 * Vom Backend berechneter Callout für eine Spielerposition.
 */
export interface PlayerCallout {
  readonly strategyId: string
  readonly stepId: string
  readonly playerId: string
  readonly callout: string | null
  readonly calloutMatchType: CalloutMatchType | null
}
