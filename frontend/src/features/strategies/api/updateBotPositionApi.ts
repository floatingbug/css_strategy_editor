import { apiFetch } from '@/shared/api/apiFetch'
import type { Strategy as StrategyDto, StrategyPositionUpdateRequest } from '@/shared/api/types'

export function updateBotPositionApi(
  strategyId: string,
  stepId: string,
  botId: string,
  payload: StrategyPositionUpdateRequest,
): Promise<StrategyDto> {
  return apiFetch<StrategyDto>(
    `/strategies/${encodeURIComponent(strategyId)}/steps/${encodeURIComponent(stepId)}/bots/${encodeURIComponent(botId)}`,
    {
      method: 'PATCH',
      body: payload,
    },
  )
}
