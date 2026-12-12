import type { Team } from '@/shared/api/types'

import { addTeamMemberApi } from '../api/addTeamMemberApi'
import { createTeamApi } from '../api/createTeamApi'
import { deleteTeamApi } from '../api/deleteTeamApi'
import { getTeamApi } from '../api/getTeamApi'
import { listTeamsApi } from '../api/listTeamsApi'
import { removeTeamMemberApi } from '../api/removeTeamMemberApi'
import { updateTeamApi } from '../api/updateTeamApi'

export function listTeams(): Promise<Team[]> {
  return listTeamsApi()
}

export function createTeam(name: string): Promise<Team> {
  return createTeamApi({ name })
}

export function getTeam(teamId: string): Promise<Team> {
  return getTeamApi(teamId)
}

export function renameTeam(team: Team, name: string): Promise<Team> {
  return updateTeamApi(team.id, { name, version: team.version })
}

export function deleteTeam(teamId: string): Promise<null> {
  return deleteTeamApi(teamId)
}

export function addMember(teamId: string, identifier: string): Promise<Team> {
  return addTeamMemberApi(teamId, { identifier })
}

export function removeMember(teamId: string, userId: string): Promise<Team> {
  return removeTeamMemberApi(teamId, userId)
}
