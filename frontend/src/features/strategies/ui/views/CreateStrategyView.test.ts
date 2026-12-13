import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia } from 'pinia'

import i18n from '@/app/i18n'
import type { Strategy as StrategyDto, Team } from '@/shared/api/types'

import * as strategyService from '../../services/strategyService'
import * as teamService from '@/features/teams/services/teamService'
import CreateStrategyView from './CreateStrategyView.vue'

const routerMock = vi.hoisted(() => ({
  push: vi.fn(),
  replace: vi.fn(),
}))

vi.mock('vue-router', async () => {
  const actual = await vi.importActual<typeof import('vue-router')>('vue-router')

  return {
    ...actual,
    useRouter: () => routerMock,
  }
})

vi.mock('../../services/strategyService')
vi.mock('@/features/teams/services/teamService')

function team(): Team {
  return {
    id: 'team-1',
    name: 'Mirage Team',
    ownerId: 'user-1',
    members: [
      {
        userId: 'user-1',
        userNumber: 123456,
        name: 'Tommy',
        email: 'tommy@example.com',
        role: 'owner',
        joinedAt: '2026-12-12T00:00:00.000Z',
      },
    ],
    createdAt: '2026-12-12T00:00:00.000Z',
    updatedAt: '2026-12-12T00:00:00.000Z',
    version: 1,
  }
}

function strategyDto(): StrategyDto {
  return {
    id: 'strategy-1',
    name: 'Mirage A Execute',
    mapId: 'de_mirage',
    team: { id: 'team-1', side: 'T', players: [] },
    bots: [],
    steps: [],
    createdAt: '2026-12-12T00:00:00.000Z',
    updatedAt: '2026-12-12T00:00:00.000Z',
    version: 1,
  }
}

function mountView() {
  return mount(CreateStrategyView, {
    global: { plugins: [i18n, createPinia()] },
  })
}

describe('CreateStrategyView', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    vi.mocked(teamService.listTeams).mockResolvedValue([team()])
  })

  it('erstellt eine Strategie mit Name, Map, Team und Seite', async () => {
    vi.mocked(strategyService.createStrategy).mockResolvedValue(strategyDto())

    const wrapper = mountView()

    await flushPromises()

    expect(wrapper.get('[data-testid="team-players"]').text()).toContain('Tommy')

    await wrapper.get('#strategy-name').setValue('Mirage A Execute')
    await wrapper.get('[data-testid="create-strategy-form"]').trigger('submit')
    await flushPromises()

    expect(strategyService.createStrategy).toHaveBeenCalledWith({
      name: 'Mirage A Execute',
      mapId: 'de_mirage',
      team: {
        id: 'team-1',
        side: 'T',
      },
      bots: [],
      steps: [],
    })
    expect(routerMock.replace).toHaveBeenCalledWith({
      name: 'strategies',
      query: { created: '1' },
    })

    wrapper.unmount()
  })

  it('verlangt einen Namen', async () => {
    const wrapper = mountView()

    await flushPromises()

    await wrapper.get('[data-testid="create-strategy-form"]').trigger('submit')
    await flushPromises()

    expect(strategyService.createStrategy).not.toHaveBeenCalled()
    expect(wrapper.text()).toContain(i18n.global.t('strategyCreate.errors.requiredName'))

    wrapper.unmount()
  })

  it('zeigt einen Hinweis ohne Teams und deaktiviert das Anlegen', async () => {
    vi.mocked(teamService.listTeams).mockResolvedValue([])

    const wrapper = mountView()

    await flushPromises()

    expect(wrapper.text()).toContain(i18n.global.t('strategyCreate.noTeams'))
    expect(
      wrapper.get('[data-testid="create-strategy-submit"]').attributes('disabled'),
    ).toBeDefined()

    wrapper.unmount()
  })
})
