import { apiFetch } from '@/shared/api/apiFetch'
import type { Team } from '@/shared/api/types'

export function removeTeamMemberApi(teamId: string, userId: string): Promise<Team> {
  return apiFetch<Team>(
    `/teams/${encodeURIComponent(teamId)}/members/${encodeURIComponent(userId)}`,
    {
      method: 'DELETE',
    },
  )
}
