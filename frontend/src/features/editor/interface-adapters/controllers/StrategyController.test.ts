import { describe, expect, it, vi } from 'vitest'

import { ApiError } from '@/shared/api/apiFetch'
import type { Strategy as StrategyDto } from '@/shared/api/types'

import { CreateStrategyEntityUseCase } from '../../application/useCases/CreateStrategyEntityUseCase'
import { Strategy } from '../../domain/entities/strategy/Strategy'
import type { StrategyDtoLoader } from '../gateways/StrategyApiGateway'
import { StrategyController } from './StrategyController'

function strategyDto(): StrategyDto {
  return {
    id: 'strategy-1',
    name: 'Dust2 Execute',
    mapId: 'de_dust2',
    team: {
      id: 'team-1',
      side: 'T',
      players: [{ id: 'player-1', name: 'Entry' }],
    },
    bots: [],
    steps: [
      {
        id: 'step-1',
        name: 'Setup',
        order: 1,
        playerPositions: [{ playerId: 'player-1', position: { x: 0.25, y: 0.75 } }],
        botPositions: [],
      },
    ],
    createdAt: '2026-12-12T10:00:00.000Z',
    updatedAt: '2026-12-12T10:00:00.000Z',
    version: 1,
  }
}

function createController() {
  const loader: StrategyDtoLoader = {
    loadStrategyDto: vi.fn(),
  }
  const controller = new StrategyController(loader, new CreateStrategyEntityUseCase())

  return { controller, loader }
}

describe('StrategyController', () => {
  it('lädt, mappt und erzeugt die Strategy-Entity', async () => {
    const { controller, loader } = createController()

    vi.mocked(loader.loadStrategyDto).mockResolvedValue(strategyDto())

    const result = await controller.loadStrategy('strategy-1')

    expect(loader.loadStrategyDto).toHaveBeenCalledWith('strategy-1')
    expect(result.errorKey).toBeNull()
    expect(result.strategy).toBeInstanceOf(Strategy)
    expect(result.strategy?.mapId).toBe('de_dust2')
    expect(result.strategy?.steps[0]?.name).toBe('Setup')
  })

  it('mappt API-Fehler auf einen Fehlerschlüssel', async () => {
    const { controller, loader } = createController()

    vi.mocked(loader.loadStrategyDto).mockRejectedValue(new ApiError('missing', 404, {}))

    const result = await controller.loadStrategy('strategy-1')

    expect(result.strategy).toBeNull()
    expect(result.errorKey).toBe('strategies.errors.notFound')
  })

  it('mappt Netzwerkfehler auf einen Fehlerschlüssel', async () => {
    const { controller, loader } = createController()

    vi.mocked(loader.loadStrategyDto).mockRejectedValue(new Error('offline'))

    const result = await controller.loadStrategy('strategy-1')

    expect(result.strategy).toBeNull()
    expect(result.errorKey).toBe('strategies.errors.network')
  })
})
