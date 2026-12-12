import type { StrategySummary } from '@/shared/api/types'

import { deleteStrategyApi } from '../api/deleteStrategyApi'
import { listStrategiesApi } from '../api/listStrategiesApi'

export function listStrategies(): Promise<StrategySummary[]> {
  return listStrategiesApi()
}

export function deleteStrategy(strategyId: string): Promise<null> {
  return deleteStrategyApi(strategyId)
}
