import { apiFetch } from '@/shared/api/apiFetch'
import type { Strategy as StrategyDto } from '@/shared/api/types'

export function getStrategyApi(strategyId: string): Promise<StrategyDto> {
  return apiFetch<StrategyDto>(`/strategies/${encodeURIComponent(strategyId)}`)
}
