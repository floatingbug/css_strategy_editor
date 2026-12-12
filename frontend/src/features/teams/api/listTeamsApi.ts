import { apiFetch } from '@/shared/api/apiFetch'
import type { Team } from '@/shared/api/types'

export function listTeamsApi(): Promise<Team[]> {
  return apiFetch<Team[]>('/teams')
}
