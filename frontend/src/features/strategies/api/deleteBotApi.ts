import { apiFetch } from '@/shared/api/apiFetch'
import type { Strategy as StrategyDto } from '@/shared/api/types'

export function deleteBotApi(strategyId: string, botId: string): Promise<StrategyDto> {
  return apiFetch<StrategyDto>(
    `/strategies/${encodeURIComponent(strategyId)}/bots/${encodeURIComponent(botId)}`,
    {
      method: 'DELETE',
    },
  )
}
