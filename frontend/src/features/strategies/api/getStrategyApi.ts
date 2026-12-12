import { apiFetch } from '@/shared/api/apiFetch'
import type { Strategy } from '@/shared/api/types'

export function getStrategyApi(strategyId: string): Promise<Strategy> {
  return apiFetch<Strategy>(`/strategies/${encodeURIComponent(strategyId)}`)
}
