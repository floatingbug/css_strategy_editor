import { apiFetch } from '@/shared/api/apiFetch'
import type { Team, TeamCreateRequest } from '@/shared/api/types'

export function createTeamApi(payload: TeamCreateRequest): Promise<Team> {
  return apiFetch<Team>('/teams', {
    method: 'POST',
    body: payload,
  })
}
