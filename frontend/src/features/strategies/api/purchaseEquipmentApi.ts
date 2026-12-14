import { apiFetch } from '@/shared/api/apiFetch'
import type { Strategy as StrategyDto, StrategyPurchaseRequest } from '@/shared/api/types'

export function purchaseEquipmentApi(
  strategyId: string,
  stepId: string,
  playerId: string,
  payload: StrategyPurchaseRequest,
): Promise<StrategyDto> {
  return apiFetch<StrategyDto>(
    `/strategies/${encodeURIComponent(strategyId)}/steps/${encodeURIComponent(stepId)}/players/${encodeURIComponent(playerId)}/purchases`,
    {
      method: 'POST',
      body: payload,
    },
  )
}
