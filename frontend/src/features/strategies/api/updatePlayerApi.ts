import { apiFetch } from '@/shared/api/apiFetch'
import type { Strategy as StrategyDto, StrategyPlayerUpdateRequest } from '@/shared/api/types'

export function updatePlayerApi(
  strategyId: string,
  playerId: string,
  payload: StrategyPlayerUpdateRequest,
): Promise<StrategyDto> {
  return apiFetch<StrategyDto>(
    `/strategies/${encodeURIComponent(strategyId)}/players/${encodeURIComponent(playerId)}`,
    {
      method: 'PATCH',
      body: payload,
    },
  )
}
