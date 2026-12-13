import { apiFetch } from '@/shared/api/apiFetch'
import type { Strategy as StrategyDto } from '@/shared/api/types'

export function duplicateStepApi(strategyId: string, stepId: string): Promise<StrategyDto> {
  return apiFetch<StrategyDto>(
    `/strategies/${encodeURIComponent(strategyId)}/steps/${encodeURIComponent(stepId)}/duplicate`,
    {
      method: 'POST',
    },
  )
}
