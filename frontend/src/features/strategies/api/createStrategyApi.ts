import { apiFetch } from '@/shared/api/apiFetch'
import type { Strategy as StrategyDto, StrategyCreateRequest } from '@/shared/api/types'

export function createStrategyApi(payload: StrategyCreateRequest): Promise<StrategyDto> {
  return apiFetch<StrategyDto>('/strategies', {
    method: 'POST',
    body: payload,
  })
}
