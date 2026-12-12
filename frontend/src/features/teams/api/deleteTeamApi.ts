import { apiFetch } from '@/shared/api/apiFetch'

export function deleteTeamApi(teamId: string): Promise<null> {
  return apiFetch<null>(`/teams/${encodeURIComponent(teamId)}`, {
    method: 'DELETE',
  })
}
