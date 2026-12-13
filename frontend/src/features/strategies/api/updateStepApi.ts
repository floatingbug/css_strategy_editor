import { apiFetch } from '@/shared/api/apiFetch'
import type { Strategy as StrategyDto, StrategyStepUpdateRequest } from '@/shared/api/types'

export function updateStepApi(
  strategyId: string,
  stepId: string,
  payload: StrategyStepUpdateRequest,
): Promise<StrategyDto> {
  return apiFetch<StrategyDto>(
    `/strategies/${encodeURIComponent(strategyId)}/steps/${encodeURIComponent(stepId)}`,
    {
      method: 'PATCH',
      body: payload,
    },
  )
}
