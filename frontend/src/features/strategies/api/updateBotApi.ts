import { apiFetch } from '@/shared/api/apiFetch'
import type { Strategy as StrategyDto, StrategyBotUpdateRequest } from '@/shared/api/types'

export function updateBotApi(
  strategyId: string,
  botId: string,
  payload: StrategyBotUpdateRequest,
): Promise<StrategyDto> {
  return apiFetch<StrategyDto>(
    `/strategies/${encodeURIComponent(strategyId)}/bots/${encodeURIComponent(botId)}`,
    {
      method: 'PATCH',
      body: payload,
    },
  )
}
