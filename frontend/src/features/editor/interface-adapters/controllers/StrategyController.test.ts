import { describe, expect, it, vi } from 'vitest'

import { ApiError } from '@/shared/api/apiFetch'
import type { Strategy as StrategyDto } from '@/shared/api/types'

import { CreateStrategyEntityUseCase } from '../../application/useCases/CreateStrategyEntityUseCase'
import { Strategy } from '../../domain/entities/strategy/Strategy'
import type {
  StrategyDtoLoader,
  StrategyPlayerSaver,
  StrategyStepSaver,
} from '../gateways/StrategyApiGateway'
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
        utilities: [],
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
  const stepSaver: StrategyStepSaver = {
    updateStep: vi.fn(),
  }
  const playerSaver: StrategyPlayerSaver = {
    updatePlayer: vi.fn(),
  }
  const controller = new StrategyController(
    loader,
    new CreateStrategyEntityUseCase(),
    stepSaver,
    playerSaver,
  )

  return { controller, loader, stepSaver, playerSaver }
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

  it('speichert Step-Eigenschaften und erzeugt die Entity neu', async () => {
    const { controller, stepSaver } = createController()
    const updated = strategyDto()

    updated.steps[0]!.name = 'Execute'
    updated.steps[0]!.order = 2
    vi.mocked(stepSaver.updateStep).mockResolvedValue(updated)

    const result = await controller.updateStep({
      strategyId: 'strategy-1',
      stepId: 'step-1',
      name: 'Execute',
      order: 2,
    })

    expect(stepSaver.updateStep).toHaveBeenCalledWith({
      strategyId: 'strategy-1',
      stepId: 'step-1',
      payload: { name: 'Execute', order: 2 },
    })
    expect(result.errorKey).toBeNull()
    expect(result.strategy).toBeInstanceOf(Strategy)
    expect(result.strategy?.steps[0]?.name).toBe('Execute')
    expect(result.strategy?.steps[0]?.order).toBe(2)
  })

  it('mappt Fehler beim Speichern auf einen Fehlerschlüssel', async () => {
    const { controller, stepSaver } = createController()

    vi.mocked(stepSaver.updateStep).mockRejectedValue(new ApiError('conflict', 409, {}))

    const result = await controller.updateStep({
      strategyId: 'strategy-1',
      stepId: 'step-1',
      name: 'Execute',
      order: 2,
    })

    expect(result.strategy).toBeNull()
    expect(result.errorKey).toBe('strategies.errors.conflict')
  })

  it('speichert die Spielerfarbe und erzeugt die Entity neu', async () => {
    const { controller, playerSaver } = createController()
    const updated = strategyDto()

    updated.team.players[0]!.color = '#38bdf8'
    vi.mocked(playerSaver.updatePlayer).mockResolvedValue(updated)

    const result = await controller.updatePlayer({
      strategyId: 'strategy-1',
      playerId: 'player-1',
      color: '#38bdf8',
    })

    expect(playerSaver.updatePlayer).toHaveBeenCalledWith({
      strategyId: 'strategy-1',
      playerId: 'player-1',
      payload: { color: '#38bdf8', utilities: undefined },
    })
    expect(result.errorKey).toBeNull()
    expect(result.strategy?.team.players[0]?.color).toBe('#38bdf8')
  })

  it('speichert das Utility-Loadout eines Spielers', async () => {
    const { controller, playerSaver } = createController()
    const updated = strategyDto()

    updated.team.players[0]!.utilities = ['smoke', 'flash']
    vi.mocked(playerSaver.updatePlayer).mockResolvedValue(updated)

    const result = await controller.updatePlayer({
      strategyId: 'strategy-1',
      playerId: 'player-1',
      utilities: ['smoke', 'flash'],
    })

    expect(playerSaver.updatePlayer).toHaveBeenCalledWith({
      strategyId: 'strategy-1',
      playerId: 'player-1',
      payload: { color: undefined, utilities: ['smoke', 'flash'] },
    })
    expect(result.errorKey).toBeNull()
    expect(result.strategy?.team.players[0]?.utilities).toEqual(['smoke', 'flash'])
  })
})
