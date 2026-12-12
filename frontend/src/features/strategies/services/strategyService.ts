import type {
  Strategy as StrategyDto,
  StrategyCreateRequest,
  StrategySummary,
} from '@/shared/api/types'

import { createStrategyApi } from '../api/createStrategyApi'
import { deleteStrategyApi } from '../api/deleteStrategyApi'
import { getStrategyApi } from '../api/getStrategyApi'
import { listStrategiesApi } from '../api/listStrategiesApi'

export function listStrategies(): Promise<StrategySummary[]> {
  return listStrategiesApi()
}

export function getStrategy(strategyId: string): Promise<StrategyDto> {
  return getStrategyApi(strategyId)
}

export function deleteStrategy(strategyId: string): Promise<null> {
  return deleteStrategyApi(strategyId)
}

export function createStrategy(input: StrategyCreateRequest): Promise<StrategyDto> {
  return createStrategyApi(input)
}
