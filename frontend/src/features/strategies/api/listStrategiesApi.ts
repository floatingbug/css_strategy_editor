import { apiFetch } from '@/shared/api/apiFetch'
import type { StrategySummary } from '@/shared/api/types'

export function listStrategiesApi(): Promise<StrategySummary[]> {
  return apiFetch<StrategySummary[]>('/strategies')
}
