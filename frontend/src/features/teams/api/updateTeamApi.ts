import { apiFetch } from '@/shared/api/apiFetch'
import type { Team, TeamUpdateRequest } from '@/shared/api/types'

export function updateTeamApi(teamId: string, payload: TeamUpdateRequest): Promise<Team> {
  return apiFetch<Team>(`/teams/${encodeURIComponent(teamId)}`, {
    method: 'PATCH',
    body: payload,
  })
}
