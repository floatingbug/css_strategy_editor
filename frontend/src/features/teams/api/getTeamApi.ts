import { apiFetch } from '@/shared/api/apiFetch'
import type { Team } from '@/shared/api/types'

export function getTeamApi(teamId: string): Promise<Team> {
  return apiFetch<Team>(`/teams/${encodeURIComponent(teamId)}`)
}
