import type { Strategy } from '../../domain/entities/strategy/Strategy'

export type LoadStrategyResult =
  | {
      readonly strategy: Strategy
      readonly errorKey: null
    }
  | {
      readonly strategy: null
      readonly errorKey: string
    }
