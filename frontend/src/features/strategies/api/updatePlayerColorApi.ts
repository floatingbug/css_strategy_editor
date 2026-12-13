import { apiFetch } from '@/shared/api/apiFetch'
import type { Strategy as StrategyDto, StrategyPlayerColorUpdateRequest } from '@/shared/api/types'

export function updatePlayerColorApi(
  strategyId: string,
  playerId: string,
  payload: StrategyPlayerColorUpdateRequest,
): Promise<StrategyDto> {
  return apiFetch<StrategyDto>(
    `/strategies/${encodeURIComponent(strategyId)}/players/${encodeURIComponent(playerId)}`,
    {
      method: 'PATCH',
      body: payload,
    },
  )
}
