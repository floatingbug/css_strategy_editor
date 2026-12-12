import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia } from 'pinia'

import i18n from '@/app/i18n'
import { useAuthStore } from '@/features/auth/store/authStore'
import type { Team } from '@/shared/api/types'

import * as teamService from '../../services/teamService'
import TeamsView from './TeamsView.vue'

vi.mock('../../services/teamService')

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

function mountView(userId = 'user-1') {
  const pinia = createPinia()
  const authStore = useAuthStore(pinia)

  authStore.user = {
    id: userId,
    userNumber: 200001,
    name: 'Alice',
    email: 'alice@example.com',
  }
  authStore.status = 'authenticated'

  const wrapper = mount(TeamsView, {
    global: { plugins: [i18n, pinia] },
  })

  return { wrapper, pinia }
}

describe('TeamsView', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    vi.mocked(teamService.listTeams).mockResolvedValue([])
  })

  it('zeigt den Leerzustand ohne Teams', async () => {
    const { wrapper } = mountView()

    await flushPromises()

    expect(wrapper.text()).toContain(i18n.global.t('teams.empty'))
    expect(wrapper.find('[data-testid="team-item"]').exists()).toBe(false)

    wrapper.unmount()
  })

  it('erstellt ein Team', async () => {
    vi.mocked(teamService.createTeam).mockResolvedValue(team())

    const { wrapper } = mountView()

    await flushPromises()

    await wrapper.get('#team-name').setValue('Mirage Team')
    await wrapper.get('[data-testid="create-team-form"]').trigger('submit')
    await flushPromises()

    expect(teamService.createTeam).toHaveBeenCalledWith('Mirage Team')
    expect(wrapper.text()).toContain('Mirage Team')
    expect(wrapper.text()).toContain(i18n.global.t('teams.notices.created'))

    wrapper.unmount()
  })

  it('zeigt Mitglieder und Verwaltungsformulare für den Owner', async () => {
    vi.mocked(teamService.listTeams).mockResolvedValue([team()])

    const { wrapper } = mountView()

    await flushPromises()

    expect(wrapper.text()).toContain('Alice')
    expect(wrapper.text()).toContain('alice@example.com')
    expect(wrapper.text()).toContain('#200001')
    expect(wrapper.find('[data-testid="add-member-form"]').exists()).toBe(true)
    expect(wrapper.find('[data-testid="rename-team-form"]').exists()).toBe(true)

    wrapper.unmount()
  })

  it('blendet Verwaltungsformulare für Nicht-Owner aus', async () => {
    vi.mocked(teamService.listTeams).mockResolvedValue([team({ ownerId: 'someone-else' })])

    const { wrapper } = mountView()

    await flushPromises()

    expect(wrapper.find('[data-testid="add-member-form"]').exists()).toBe(false)
    expect(wrapper.find('[data-testid="rename-team-form"]').exists()).toBe(false)
    expect(wrapper.text()).toContain(i18n.global.t('teams.ownerOnlyHint'))

    wrapper.unmount()
  })

  it('fügt ein Mitglied hinzu', async () => {
    vi.mocked(teamService.listTeams).mockResolvedValue([team()])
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

    const { wrapper } = mountView()

    await flushPromises()

    await wrapper.get('#member-identifier').setValue('bob@example.com')
    await wrapper.get('[data-testid="add-member-form"]').trigger('submit')
    await flushPromises()

    expect(teamService.addMember).toHaveBeenCalledWith('team-1', 'bob@example.com')
    expect(wrapper.text()).toContain('Bob')
    expect(wrapper.text()).toContain('bob@example.com')

    wrapper.unmount()
  })

  it('wählt ein anderes Team aus', async () => {
    vi.mocked(teamService.listTeams).mockResolvedValue([
      team(),
      team({ id: 'team-2', name: 'Zweites Team' }),
    ])

    const { wrapper } = mountView()

    await flushPromises()

    const items = wrapper.findAll('[data-testid="team-item"]')

    await items[1]!.trigger('click')

    expect(wrapper.text()).toContain('Zweites Team')
    expect(wrapper.get('[data-testid="team-item"][aria-pressed="true"]').text()).toContain(
      'Zweites Team',
    )

    wrapper.unmount()
  })
})
