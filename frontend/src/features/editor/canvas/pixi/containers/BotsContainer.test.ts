import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { Point } from 'pixi.js'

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
  const commit = vi.fn()
  const getPosition = vi.fn<() => Position | null>().mockReturnValue(null)
  const toNormalized = vi.fn()

  class BotController {
    static instances: BotController[] = []

    readonly options: unknown
    readonly applyStepPosition = applyStepPosition
    readonly commit = commit
    readonly getPosition = getPosition
    readonly toNormalized = toNormalized
    readonly botId: string

    constructor(options: { bot: { id: string } }) {
      this.options = options
      this.botId = options.bot.id
      BotController.instances.push(this)
    }
  }

  return { BotController, applyStepPosition, commit, getPosition, toNormalized }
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
    controllerMock.getPosition.mockReturnValue(null)
  })

  function createContainer() {
    const onBotPositionCommit = vi.fn()
    const container = new BotsContainer({
      bots: [new Bot('bot-1', 'Enemy 1'), new Bot('bot-2', 'Enemy 2')],
      onBotPositionCommit,
    })

    return { container, onBotPositionCommit }
  }

  it('erzeugt pro Bot einen Controller und einen Marker', () => {
    const { container, onBotPositionCommit } = createContainer()

    expect(controllerMock.BotController.instances).toHaveLength(2)
    expect(containerMock.BotContainer.instances).toHaveLength(2)
    expect(controllerMock.BotController.instances[0]!.options).toMatchObject({
      bot: { id: 'bot-1' },
      onBotPositionCommit,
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
