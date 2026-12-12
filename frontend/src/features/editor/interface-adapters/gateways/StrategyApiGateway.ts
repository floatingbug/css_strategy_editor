import { getStrategyApi } from '@/features/strategies/api/getStrategyApi'
import type { Strategy as StrategyDto } from '@/shared/api/types'

export interface StrategyDtoLoader {
  loadStrategyDto(strategyId: string): Promise<StrategyDto>
}

/**
 * Kapselt den HTTP-Zugriff auf eine einzelne Strategie.
 */
export class StrategyApiGateway implements StrategyDtoLoader {
  loadStrategyDto(strategyId: string): Promise<StrategyDto> {
    return getStrategyApi(strategyId)
  }
}
