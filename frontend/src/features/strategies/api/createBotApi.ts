import { apiFetch } from '@/shared/api/apiFetch'
import type { Strategy as StrategyDto, StrategyBotCreateRequest } from '@/shared/api/types'

export function createBotApi(
  strategyId: string,
  payload: StrategyBotCreateRequest,
): Promise<StrategyDto> {
  return apiFetch<StrategyDto>(`/strategies/${encodeURIComponent(strategyId)}/bots`, {
    method: 'POST',
    body: payload,
  })
}
