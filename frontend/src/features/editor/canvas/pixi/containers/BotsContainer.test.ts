import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { Point } from 'pixi.js'

import type { BotPositionUpdatedMessage } from '../../../application/models/BotPositionUpdatedMessage'
import type { BotMoveRejectedMessage } from '../../../application/models/BotMoveRejectedMessage'
import type { ApplyBotPositionUpdateUseCase } from '../../../application/useCases/ApplyBotPositionUpdateUseCase'
import type { MoveBotUseCase } from '../../../application/useCases/MoveBotUseCase'
import type { RequestBotCalloutUseCase } from '../../../application/useCases/RequestBotCalloutUseCase'
import { Bot } from '../../../domain/entities/strategy/Bot'
import { Step } from '../../../domain/entities/strategy/Step'
import { BotPosition } from '../../../domain/valueObjects/BotPosition'
import { Position } from '../../../domain/valueObjects/Position'
import type { MapViewport } from '../MapViewport'

const pixiMock = vi.hoisted(() => {
  class Container {
    static instances: Container[] = []

    children: unknown[] = []
    destroyCalls = 0

    constructor() {
      Container.instances.push(this)
    }

    addChild(...children: Container[]): this {
      this.children.push(...children)
      return this
    }

    destroy(): void {
      this.destroyCalls += 1
    }
  }

  return { Container }
})

vi.mock('pixi.js', () => ({
  Container: pixiMock.Container,
}))

const controllerMock = vi.hoisted(() => {
  const applyStepPosition = vi.fn()
  const emitInitialPosition = vi.fn()
  const requestInitialCallout = vi.fn(async () => undefined)
  const applyBotPositionUpdate = vi.fn()
  const applyBotMoveRejected = vi.fn()

  class BotController {
    static instances: BotController[] = []

    readonly options: unknown
    readonly applyStepPosition = applyStepPosition
    readonly emitInitialPosition = emitInitialPosition
    readonly requestInitialCallout = requestInitialCallout
    readonly applyBotPositionUpdate = applyBotPositionUpdate
    readonly applyBotMoveRejected = applyBotMoveRejected
    readonly botId: string

    constructor(options: { bot: { id: string } }) {
      this.options = options
      this.botId = options.bot.id
      BotController.instances.push(this)
    }
  }

  return {
    BotController,
    applyStepPosition,
    emitInitialPosition,
    requestInitialCallout,
    applyBotPositionUpdate,
    applyBotMoveRejected,
  }
})

const containerMock = vi.hoisted(() => {
  class BotContainer {
    static instances: BotContainer[] = []

    isPlaced = false
    readonly botId: string
    readonly showPosition = vi.fn()
    readonly layout = vi.fn()
    readonly placeAt = vi.fn()
    readonly destroy = vi.fn()

    constructor(controller: { botId: string }) {
      this.botId = controller.botId
      BotContainer.instances.push(this)
    }
  }

  return { BotContainer }
})

vi.mock('../../../interface-adapters/controllers/BotController', () => ({
  BotController: controllerMock.BotController,
}))
vi.mock('./BotContainer', () => ({
  BotContainer: containerMock.BotContainer,
}))

import { BotsContainer } from './BotsContainer'

describe('BotsContainer', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    pixiMock.Container.instances = []
    controllerMock.BotController.instances = []
    containerMock.BotContainer.instances = []
  })

  function createContainer() {
    const onBotPositionChange = vi.fn()
    const container = new BotsContainer({
      bots: [new Bot('bot-1', 'Enemy 1'), new Bot('bot-2', 'Enemy 2')],
      moveBotUseCase: {} as MoveBotUseCase,
      applyBotPositionUpdateUseCase: {} as ApplyBotPositionUpdateUseCase,
      requestBotCalloutUseCase: {} as RequestBotCalloutUseCase,
      onBotPositionChange,
    })

    return { container, onBotPositionChange }
  }

  it('erzeugt pro Bot einen Controller und einen Marker', () => {
    const { container, onBotPositionChange } = createContainer()

    expect(controllerMock.BotController.instances).toHaveLength(2)
    expect(containerMock.BotContainer.instances).toHaveLength(2)
    expect(controllerMock.BotController.instances[0]!.options).toMatchObject({
      bot: { id: 'bot-1' },
      onBotPositionChange,
    })
    expect(container.children).toEqual(containerMock.BotContainer.instances)
  })

  it('zeigt die Positionen des übergebenen Schritts an', () => {
    const { container } = createContainer()
    const step = new Step(
      'step-1',
      'Setup',
      0,
      [],
      [new BotPosition('bot-1', new Position(0.2, 0.3)), new BotPosition('bot-2', null)],
    )

    container.applyStep(step)

    expect(controllerMock.applyStepPosition).toHaveBeenCalledWith(new Position(0.2, 0.3))
    expect(controllerMock.applyStepPosition).toHaveBeenCalledWith(null)
    expect(containerMock.BotContainer.instances[0]!.showPosition).toHaveBeenCalledWith(
      new Position(0.2, 0.3),
    )
    expect(containerMock.BotContainer.instances[1]!.showPosition).toHaveBeenCalledWith(null)
  })

  it('zeigt unplatzierte Bots auf den Spawn-Punkten der Gegenseite', () => {
    const { container } = createContainer()
    const spawn = new Position(0.8, 0.2)
    const step = new Step(
      'step-1',
      'Setup',
      0,
      [],
      [new BotPosition('bot-1', null), new BotPosition('bot-2', null)],
    )

    container.applyStep(step, [spawn])

    expect(controllerMock.applyStepPosition).toHaveBeenCalledTimes(2)
    expect(controllerMock.applyStepPosition).toHaveBeenNthCalledWith(1, spawn)
    expect(controllerMock.applyStepPosition).toHaveBeenNthCalledWith(2, spawn)
    expect(containerMock.BotContainer.instances[0]!.showPosition).toHaveBeenCalledWith(spawn)
    expect(containerMock.BotContainer.instances[1]!.showPosition).toHaveBeenCalledWith(spawn)
  })

  it('bevorzugt gespeicherte Positionen vor den Spawn-Punkten', () => {
    const { container } = createContainer()
    const stored = new Position(0.4, 0.5)
    const step = new Step(
      'step-1',
      'Setup',
      0,
      [],
      [new BotPosition('bot-1', stored), new BotPosition('bot-2', null)],
    )

    container.applyStep(step, [new Position(0.8, 0.2)])

    expect(controllerMock.applyStepPosition).toHaveBeenNthCalledWith(1, stored)
    expect(containerMock.BotContainer.instances[0]!.showPosition).toHaveBeenCalledWith(stored)
  })

  it('übernimmt bestätigte Positionen aus dem Realtime-Port', () => {
    const { container } = createContainer()
    const position = new Position(0.4, 0.5)

    controllerMock.applyBotPositionUpdate.mockReturnValue({ botId: 'bot-1', position })

    container.applyPositionUpdate({
      strategyId: 'strategy-1',
      stepId: 'step-1',
      botId: 'bot-1',
      position,
      callout: null,
      calloutMatchType: null,
      confirmed: true,
    } as BotPositionUpdatedMessage)

    expect(containerMock.BotContainer.instances[0]!.showPosition).toHaveBeenCalledWith(position)
  })

  it('setzt den Marker bei einer Ablehnung zurück', () => {
    const { container } = createContainer()
    const position = new Position(0.2, 0.3)

    controllerMock.applyBotMoveRejected.mockReturnValue(position)

    container.applyMoveRejected({
      strategyId: 'strategy-1',
      stepId: 'step-1',
      botId: 'bot-1',
      position,
      reason: 'invalid',
    } as BotMoveRejectedMessage)

    expect(containerMock.BotContainer.instances[0]!.showPosition).toHaveBeenCalledWith(position)
  })

  it('meldet unplatzierte Bots', () => {
    const { container } = createContainer()

    containerMock.BotContainer.instances[0]!.isPlaced = true
    containerMock.BotContainer.instances[1]!.isPlaced = false

    expect(container.hasUnplacedBot).toBe(true)

    containerMock.BotContainer.instances[1]!.isPlaced = true

    expect(container.hasUnplacedBot).toBe(false)
  })

  it('platziert den ersten unplatzierten Bot', () => {
    const { container } = createContainer()
    const point = { x: 300, y: 200 } as Point

    containerMock.BotContainer.instances[0]!.isPlaced = true
    container.placeAt(point)

    expect(containerMock.BotContainer.instances[0]!.placeAt).not.toHaveBeenCalled()
    expect(containerMock.BotContainer.instances[1]!.placeAt).toHaveBeenCalledWith(point)
  })

  it('meldet initiale Positionen und Callouts', () => {
    const { container } = createContainer()

    container.emitInitialPositions()
    container.requestInitialCallouts()

    expect(controllerMock.emitInitialPosition).toHaveBeenCalledTimes(2)
    expect(controllerMock.requestInitialCallout).toHaveBeenCalledTimes(2)
  })

  it('legt alle Marker neu aus', () => {
    const { container } = createContainer()
    const viewport = { scale: 1 } as unknown as MapViewport

    container.layout(viewport)

    expect(containerMock.BotContainer.instances[0]!.layout).toHaveBeenCalledWith(viewport)
    expect(containerMock.BotContainer.instances[1]!.layout).toHaveBeenCalledWith(viewport)
  })

  it('zerstört alle Marker', () => {
    const { container } = createContainer()

    container.destroy()

    expect(containerMock.BotContainer.instances[0]!.destroy).toHaveBeenCalledTimes(1)
    expect(containerMock.BotContainer.instances[1]!.destroy).toHaveBeenCalledTimes(1)
    expect(container.all).toEqual([])
  })
})
