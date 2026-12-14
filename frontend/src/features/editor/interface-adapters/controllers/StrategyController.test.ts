import { describe, expect, it, vi } from 'vitest'

import { ApiError } from '@/shared/api/apiFetch'
import type { EquipmentCatalog, Strategy as StrategyDto } from '@/shared/api/types'

import { CreateStrategyEntityUseCase } from '../../application/useCases/CreateStrategyEntityUseCase'
import { Strategy } from '../../domain/entities/strategy/Strategy'
import { Position } from '../../domain/valueObjects/Position'
import type {
  EquipmentCatalogLoader,
  StrategyBotManager,
  StrategyBotPositionSaver,
  StrategyDtoLoader,
  StrategyPlayerSaver,
  StrategyPurchaseSaver,
  StrategyStepManager,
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
  const stepManager: StrategyStepManager = {
    createStep: vi.fn(),
    duplicateStep: vi.fn(),
    deleteStep: vi.fn(),
  }
  const playerSaver: StrategyPlayerSaver = {
    updatePlayer: vi.fn(),
  }
  const purchaseSaver: StrategyPurchaseSaver = {
    purchaseEquipment: vi.fn(),
  }
  const catalogLoader: EquipmentCatalogLoader = {
    loadEquipmentCatalog: vi.fn(),
  }
  const botPositionSaver: StrategyBotPositionSaver = {
    updateBotPosition: vi.fn(),
  }
  const botManager: StrategyBotManager = {
    createBot: vi.fn(),
    updateBot: vi.fn(),
    deleteBot: vi.fn(),
  }
  const controller = new StrategyController(
    loader,
    new CreateStrategyEntityUseCase(),
    stepSaver,
    playerSaver,
    stepManager,
    purchaseSaver,
    catalogLoader,
    botPositionSaver,
    botManager,
  )

  return {
    controller,
    loader,
    stepSaver,
    stepManager,
    playerSaver,
    purchaseSaver,
    catalogLoader,
    botPositionSaver,
    botManager,
  }
}

function equipmentCatalog(): EquipmentCatalog {
  return {
    startingMoney: 800,
    categories: [
      {
        id: 'utilities',
        items: [
          {
            id: 'smoke',
            price: 300,
            utilityType: 'smoke',
            purchases: [{ type: 'buy_utility', utilityType: 'smoke' }],
          },
        ],
      },
    ],
  }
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

  it('legt einen Schritt an und erzeugt die Entity neu', async () => {
    const { controller, stepManager } = createController()
    const updated = strategyDto()

    updated.steps.push({
      id: 'step-2',
      name: 'New Step',
      order: 2,
      playerPositions: [],
      botPositions: [],
      utilities: [],
    })
    vi.mocked(stepManager.createStep).mockResolvedValue(updated)

    const result = await controller.createStep({ strategyId: 'strategy-1' })

    expect(stepManager.createStep).toHaveBeenCalledWith('strategy-1')
    expect(result.errorKey).toBeNull()
    expect(result.strategy?.steps).toHaveLength(2)
  })

  it('dupliziert und löscht Schritte über das Gateway', async () => {
    const { controller, stepManager } = createController()
    const updated = strategyDto()

    vi.mocked(stepManager.duplicateStep).mockResolvedValue(updated)
    vi.mocked(stepManager.deleteStep).mockResolvedValue(updated)

    const duplicated = await controller.duplicateStep({
      strategyId: 'strategy-1',
      stepId: 'step-1',
    })
    const deleted = await controller.deleteStep({
      strategyId: 'strategy-1',
      stepId: 'step-1',
    })

    expect(stepManager.duplicateStep).toHaveBeenCalledWith({
      strategyId: 'strategy-1',
      stepId: 'step-1',
    })
    expect(stepManager.deleteStep).toHaveBeenCalledWith({
      strategyId: 'strategy-1',
      stepId: 'step-1',
    })
    expect(duplicated.strategy).toBeInstanceOf(Strategy)
    expect(deleted.strategy).toBeInstanceOf(Strategy)
  })

  it('mappt Fehler beim Anlegen eines Schritts auf einen Fehlerschlüssel', async () => {
    const { controller, stepManager } = createController()

    vi.mocked(stepManager.createStep).mockRejectedValue(new ApiError('conflict', 409, {}))

    const result = await controller.createStep({ strategyId: 'strategy-1' })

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
      payload: { color: '#38bdf8' },
    })
    expect(result.errorKey).toBeNull()
    expect(result.strategy?.team.players[0]?.color).toBe('#38bdf8')
  })

  it('speichert eine Bot-Position und erzeugt die Entity neu', async () => {
    const { controller, botPositionSaver } = createController()
    const updated = strategyDto()

    updated.steps[0]!.botPositions = [{ botId: 'bot-1', position: { x: 0.3, y: 0.4 } }]
    vi.mocked(botPositionSaver.updateBotPosition).mockResolvedValue(updated)

    const result = await controller.updateBotPosition({
      strategyId: 'strategy-1',
      stepId: 'step-1',
      botId: 'bot-1',
      position: new Position(0.3, 0.4),
      version: 3,
    })

    expect(botPositionSaver.updateBotPosition).toHaveBeenCalledWith({
      strategyId: 'strategy-1',
      stepId: 'step-1',
      botId: 'bot-1',
      payload: { position: { x: 0.3, y: 0.4 }, version: 3 },
    })
    expect(result.errorKey).toBeNull()
    expect(result.strategy?.steps[0]?.botPositions[0]?.position).toEqual(new Position(0.3, 0.4))
  })

  it('mappt Fehler beim Speichern der Bot-Position auf einen Fehlerschlüssel', async () => {
    const { controller, botPositionSaver } = createController()

    vi.mocked(botPositionSaver.updateBotPosition).mockRejectedValue(
      new ApiError('conflict', 409, {}),
    )

    const result = await controller.updateBotPosition({
      strategyId: 'strategy-1',
      stepId: 'step-1',
      botId: 'bot-1',
      position: new Position(0.3, 0.4),
      version: 3,
    })

    expect(result.strategy).toBeNull()
    expect(result.errorKey).toBe('strategies.errors.conflict')
  })

  it('legt einen Bot an und erzeugt die Entity neu', async () => {
    const { controller, botManager } = createController()
    const updated = strategyDto()

    updated.bots = [{ id: 'bot-2', name: 'Enemy 2' }]
    vi.mocked(botManager.createBot).mockResolvedValue(updated)

    const result = await controller.createBot({ strategyId: 'strategy-1', name: 'Enemy 2' })

    expect(botManager.createBot).toHaveBeenCalledWith({
      strategyId: 'strategy-1',
      payload: { name: 'Enemy 2' },
    })
    expect(result.errorKey).toBeNull()
    expect(result.strategy?.bots[0]?.name).toBe('Enemy 2')
  })

  it('benennt einen Bot um und erzeugt die Entity neu', async () => {
    const { controller, botManager } = createController()
    const updated = strategyDto()

    updated.bots = [{ id: 'bot-1', name: 'Geist' }]
    vi.mocked(botManager.updateBot).mockResolvedValue(updated)

    const result = await controller.updateBot({
      strategyId: 'strategy-1',
      botId: 'bot-1',
      name: 'Geist',
    })

    expect(botManager.updateBot).toHaveBeenCalledWith({
      strategyId: 'strategy-1',
      botId: 'bot-1',
      payload: { name: 'Geist' },
    })
    expect(result.strategy?.bots[0]?.name).toBe('Geist')
  })

  it('löscht einen Bot und erzeugt die Entity neu', async () => {
    const { controller, botManager } = createController()

    vi.mocked(botManager.deleteBot).mockResolvedValue(strategyDto())

    const result = await controller.deleteBot({ strategyId: 'strategy-1', botId: 'bot-1' })

    expect(botManager.deleteBot).toHaveBeenCalledWith({ strategyId: 'strategy-1', botId: 'bot-1' })
    expect(result.errorKey).toBeNull()
    expect(result.strategy?.bots).toEqual([])
  })

  it('mappt Fehler beim Anlegen eines Bots auf einen Fehlerschlüssel', async () => {
    const { controller, botManager } = createController()

    vi.mocked(botManager.createBot).mockRejectedValue(new ApiError('invalid', 400, {}))

    const result = await controller.createBot({ strategyId: 'strategy-1', name: '' })

    expect(result.strategy).toBeNull()
    expect(result.errorKey).toBe('strategies.errors.invalidInput')
  })

  it('lädt den Ausrüstungs-Katalog', async () => {
    const { controller, catalogLoader } = createController()

    vi.mocked(catalogLoader.loadEquipmentCatalog).mockResolvedValue(equipmentCatalog())

    const result = await controller.loadEquipmentCatalog()

    expect(catalogLoader.loadEquipmentCatalog).toHaveBeenCalledTimes(1)
    expect(result.errorKey).toBeNull()
    expect(result.catalog?.startingMoney).toBe(800)
    expect(result.catalog?.categories[0]?.items[0]?.price).toBe(300)
  })

  it('mappt Fehler beim Laden des Katalogs auf einen Fehlerschlüssel', async () => {
    const { controller, catalogLoader } = createController()

    vi.mocked(catalogLoader.loadEquipmentCatalog).mockRejectedValue(
      new ApiError('offline', 500, {}),
    )

    const result = await controller.loadEquipmentCatalog()

    expect(result.catalog).toBeNull()
    expect(result.errorKey).toBe('strategies.errors.generic')
  })

  it('kauft Ausrüstung und erzeugt die Entity neu', async () => {
    const { controller, purchaseSaver } = createController()

    vi.mocked(purchaseSaver.purchaseEquipment).mockResolvedValue(strategyDto())

    const result = await controller.purchaseEquipment({
      strategyId: 'strategy-1',
      stepId: 'step-1',
      playerId: 'player-1',
      items: [{ itemId: 'smoke' }],
    })

    expect(purchaseSaver.purchaseEquipment).toHaveBeenCalledWith({
      strategyId: 'strategy-1',
      stepId: 'step-1',
      playerId: 'player-1',
      payload: { items: [{ itemId: 'smoke' }] },
    })
    expect(result.errorKey).toBeNull()
    expect(result.strategy).toBeInstanceOf(Strategy)
  })

  it('mappt Fehler beim Kauf auf einen Fehlerschlüssel', async () => {
    const { controller, purchaseSaver } = createController()

    vi.mocked(purchaseSaver.purchaseEquipment).mockRejectedValue(new ApiError('invalid', 400, {}))

    const result = await controller.purchaseEquipment({
      strategyId: 'strategy-1',
      stepId: 'step-1',
      playerId: 'player-1',
      items: [{ itemId: 'awp' }],
    })

    expect(result.strategy).toBeNull()
    expect(result.errorKey).toBe('strategies.errors.invalidInput')
  })
})
