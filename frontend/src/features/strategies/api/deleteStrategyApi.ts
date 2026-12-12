import { apiFetch } from '@/shared/api/apiFetch'

export function deleteStrategyApi(strategyId: string): Promise<null> {
  return apiFetch<null>(`/strategies/${encodeURIComponent(strategyId)}`, {
    method: 'DELETE',
  })
}
