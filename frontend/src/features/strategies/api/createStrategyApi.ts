import { apiFetch } from '@/shared/api/apiFetch'
import type { Strategy, StrategyCreateRequest } from '@/shared/api/types'

export function createStrategyApi(payload: StrategyCreateRequest): Promise<Strategy> {
  return apiFetch<Strategy>('/strategies', {
    method: 'POST',
    body: payload,
  })
}
