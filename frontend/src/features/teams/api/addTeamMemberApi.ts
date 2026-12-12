import { apiFetch } from '@/shared/api/apiFetch'
import type { Team, TeamMemberAddRequest } from '@/shared/api/types'

export function addTeamMemberApi(teamId: string, payload: TeamMemberAddRequest): Promise<Team> {
  return apiFetch<Team>(`/teams/${encodeURIComponent(teamId)}/members`, {
    method: 'POST',
    body: payload,
  })
}
