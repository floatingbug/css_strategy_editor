import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

import { ApiError } from '@/shared/api/apiFetch'
import type { Team } from '@/shared/api/types'

import * as teamService from '../services/teamService'
import { useTeamStore } from './teamStore'

vi.mock('../services/teamService')

function team(overrides: Partial<Team> = {}): Team {
  return {
    id: 'team-1',
    name: 'Mirage Team',
    ownerId: 'user-1',
    members: [
      {
        userId: 'user-1',
        userNumber: 200001,
        name: 'Alice',
        email: 'alice@example.com',
        role: 'owner',
        joinedAt: '2026-12-12T00:00:00.000Z',
      },
    ],
    createdAt: '2026-12-12T00:00:00.000Z',
    updatedAt: '2026-12-12T00:00:00.000Z',
    version: 1,
    ...overrides,
  }
}

describe('teamStore', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.resetAllMocks()
  })

  it('lädt Teams und wählt das erste aus', async () => {
    vi.mocked(teamService.listTeams).mockResolvedValue([team()])

    const store = useTeamStore()
    await store.loadTeams()

    expect(store.teams).toHaveLength(1)
    expect(store.selectedTeamId).toBe('team-1')
    expect(store.selectedTeam?.name).toBe('Mirage Team')
    expect(store.renameForm.name).toBe('Mirage Team')
  })

  it('mappt Ladefehler', async () => {
    vi.mocked(teamService.listTeams).mockRejectedValue(new Error('offline'))

    const store = useTeamStore()
    await store.loadTeams()

    expect(store.errorKey).toBe('teams.errors.network')
  })

  it('erstellt ein Team und wählt es aus', async () => {
    vi.mocked(teamService.createTeam).mockResolvedValue(team({ id: 'team-2', name: 'Neues Team' }))

    const store = useTeamStore()
    store.createForm.name = 'Neues Team'

    await store.createTeam()

    expect(teamService.createTeam).toHaveBeenCalledWith('Neues Team')
    expect(store.selectedTeamId).toBe('team-2')
    expect(store.createForm.name).toBe('')
    expect(store.noticeKey).toBe('teams.notices.created')
  })

  it('verlangt einen Teamnamen', async () => {
    const store = useTeamStore()
    store.createForm.name = '   '

    await store.createTeam()

    expect(teamService.createTeam).not.toHaveBeenCalled()
    expect(store.errorKey).toBe('teams.errors.requiredName')
  })

  it('fügt ein Mitglied hinzu und aktualisiert das Team', async () => {
    vi.mocked(teamService.addMember).mockResolvedValue(
      team({
        version: 2,
        members: [
          ...team().members,
          {
            userId: 'user-2',
            userNumber: 200002,
            name: 'Bob',
            email: 'bob@example.com',
            role: 'member',
            joinedAt: '2026-12-12T00:00:00.000Z',
          },
        ],
      }),
    )

    const store = useTeamStore()
    store.teams = [team()]
    store.selectedTeamId = 'team-1'
    store.addMemberForm.identifier = 'bob@example.com'

    await store.addMember()

    expect(teamService.addMember).toHaveBeenCalledWith('team-1', 'bob@example.com')
    expect(store.selectedTeam?.members).toHaveLength(2)
    expect(store.addMemberForm.identifier).toBe('')
    expect(store.noticeKey).toBe('teams.notices.memberAdded')
  })

  it('mappt ein bereits vorhandenes Mitglied auf einen eigenen Fehler', async () => {
    vi.mocked(teamService.addMember).mockRejectedValue(new ApiError('exists', 409, {}))

    const store = useTeamStore()
    store.teams = [team()]
    store.selectedTeamId = 'team-1'
    store.addMemberForm.identifier = 'alice@example.com'

    await store.addMember()

    expect(store.errorKey).toBe('teams.errors.memberExists')
  })

  it('entfernt ein Mitglied', async () => {
    vi.mocked(teamService.removeMember).mockResolvedValue(team({ version: 2, members: [] }))

    const store = useTeamStore()
    store.teams = [team()]
    store.selectedTeamId = 'team-1'

    await store.removeMember('user-2')

    expect(teamService.removeMember).toHaveBeenCalledWith('team-1', 'user-2')
    expect(store.selectedTeam?.members).toHaveLength(0)
    expect(store.noticeKey).toBe('teams.notices.memberRemoved')
  })

  it('benennt das ausgewählte Team um', async () => {
    vi.mocked(teamService.renameTeam).mockResolvedValue(team({ name: 'Neuer Name', version: 2 }))

    const store = useTeamStore()
    store.teams = [team()]
    store.selectedTeamId = 'team-1'
    store.renameForm.name = 'Neuer Name'

    await store.renameSelectedTeam()

    expect(teamService.renameTeam).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'team-1' }),
      'Neuer Name',
    )
    expect(store.selectedTeam?.name).toBe('Neuer Name')
    expect(store.noticeKey).toBe('teams.notices.renamed')
  })

  it('löscht das ausgewählte Team und wählt das nächste', async () => {
    vi.mocked(teamService.deleteTeam).mockResolvedValue(null)

    const store = useTeamStore()
    store.teams = [team(), team({ id: 'team-2', name: 'Zweites Team' })]
    store.selectedTeamId = 'team-1'

    await store.deleteSelectedTeam()

    expect(teamService.deleteTeam).toHaveBeenCalledWith('team-1')
    expect(store.teams).toHaveLength(1)
    expect(store.selectedTeamId).toBe('team-2')
    expect(store.noticeKey).toBe('teams.notices.deleted')
  })
})
