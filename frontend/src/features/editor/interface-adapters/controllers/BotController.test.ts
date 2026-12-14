import { beforeEach, describe, expect, it, vi } from 'vitest'
import { Point } from 'pixi.js'

import type { BotPositionUpdatedMessage } from '../../application/models/BotPositionUpdatedMessage'
import { ApplyBotPositionUpdateUseCase } from '../../application/useCases/ApplyBotPositionUpdateUseCase'
import { MoveBotUseCase } from '../../application/useCases/MoveBotUseCase'
import { RequestBotCalloutUseCase } from '../../application/useCases/RequestBotCalloutUseCase'
import type { StrategyRealtimePort } from '../../application/ports/StrategyRealtimePort'
import type { Bot } from '../../domain/entities/strategy/Bot'
import { Position } from '../../domain/valueObjects/Position'
import { MapViewport } from '../../canvas/pixi/MapViewport'
import { BotController } from './BotController'

const viewport = new MapViewport(800, 450, 2048, 2048)

function createPort() {
  const moveBot = vi.fn()
  const commitBotMove = vi.fn()
  const requestBotCallout = vi.fn(async () => null)
  const port: StrategyRealtimePort = {
    connect: vi.fn(),
    disconnect: vi.fn(),
    joinStrategy: vi.fn(),
    leaveStrategy: vi.fn(),
    movePlayer: vi.fn(),
    commitPlayerMove: vi.fn(),
    onPlayerPositionUpdated: vi.fn(() => () => undefined),
    onPlayerMoveRejected: vi.fn(() => () => undefined),
    onStrategyUpdated: vi.fn(() => () => undefined),
    requestPlayerCallout: vi.fn(async () => null),
    moveBot,
    commitBotMove,
    requestBotCallout,
    onBotPositionUpdated: vi.fn(() => () => undefined),
    onBotMoveRejected: vi.fn(() => () => undefined),
  }

  return { port, moveBot, commitBotMove, requestBotCallout }
}

function createController() {
  const { port, moveBot, commitBotMove, requestBotCallout } = createPort()
  const bot: Bot = { id: 'bot-1', name: 'Enemy 1' }
  const applyUseCase = new ApplyBotPositionUpdateUseCase('strategy-1', 'step-1')
  let now = 0
  const moveUseCase = new MoveBotUseCase(port, 'strategy-1', 'step-1', () => (now += 100))
  const requestCalloutUseCase = new RequestBotCalloutUseCase(port, 'strategy-1', 'step-1')
  const onBotPositionChange = vi.fn()
  const controller = new BotController({
    bot,
    moveBotUseCase: moveUseCase,
    applyBotPositionUpdateUseCase: applyUseCase,
    requestBotCalloutUseCase: requestCalloutUseCase,
    onBotPositionChange,
  })

  controller.applyStepPosition(new Position(0.5, 0.5))

  return { controller, moveBot, commitBotMove, requestBotCallout, onBotPositionChange }
}

function message(overrides: Partial<BotPositionUpdatedMessage> = {}): BotPositionUpdatedMessage {
  return {
    strategyId: 'strategy-1',
    stepId: 'step-1',
    botId: 'bot-1',
    position: new Position(0.2, 0.3),
    callout: null,
    calloutMatchType: null,
    confirmed: true,
    ...overrides,
  }
}

describe('BotController', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('liefert ID und Namen des Bots', () => {
    const { controller } = createController()

    expect(controller.botId).toBe('bot-1')
    expect(controller.botName).toBe('Enemy 1')
  })

  it('rechnet Pixi-Punkte um und sendet eine Vorschau', () => {
    const { controller, moveBot } = createController()

    const result = controller.previewMove(new Point(400, 225), viewport)

    expect(result.x).toBeCloseTo(0.5)
    expect(result.y).toBeCloseTo(0.5)
    expect(moveBot).toHaveBeenCalledWith({
      strategyId: 'strategy-1',
      stepId: 'step-1',
      botId: 'bot-1',
      position: expect.any(Position),
    })
  })

  it('verändert die verbindliche Position nicht durch eine Vorschau', () => {
    const { controller } = createController()

    controller.previewMove(new Point(265, 112.5), viewport)

    expect(controller.getPosition()?.x).toBeCloseTo(0.5)
    expect(controller.getPosition()?.y).toBeCloseTo(0.5)
  })

  it('begrenzt Positionen auf den Kartenbereich', () => {
    const { controller } = createController()

    const result = controller.previewMove(new Point(-100, -100), viewport)

    expect(result.x).toBe(0)
    expect(result.y).toBe(0)
  })

  it('sendet beim Commit die finale Position', () => {
    const { controller, commitBotMove } = createController()

    controller.commitMove(new Point(400, 225), viewport)

    expect(commitBotMove).toHaveBeenCalledWith({
      strategyId: 'strategy-1',
      stepId: 'step-1',
      botId: 'bot-1',
      position: expect.any(Position),
    })
  })

  it('übernimmt eine bestätigte Serverposition und meldet die Änderung', () => {
    const { controller, onBotPositionChange } = createController()

    const change = controller.applyBotPositionUpdate(message({ callout: 'Middle' }))

    expect(change?.callout).toBe('Middle')
    expect(controller.getPosition()?.x).toBeCloseTo(0.2)
    expect(controller.getPosition()?.y).toBeCloseTo(0.3)
    expect(onBotPositionChange).toHaveBeenCalledWith({
      botId: 'bot-1',
      position: expect.any(Position),
      callout: 'Middle',
      calloutMatchType: null,
    })
  })

  it('aktualisiert bei unbestätigten Nachrichten nur die Position', () => {
    const { controller, onBotPositionChange } = createController()

    controller.applyBotPositionUpdate(message({ confirmed: false }))

    expect(controller.getPosition()?.x).toBeCloseTo(0.2)
    expect(onBotPositionChange).not.toHaveBeenCalled()
  })

  it('ignoriert Nachrichten für andere Bots oder Schritte', () => {
    const { controller } = createController()

    expect(controller.applyBotPositionUpdate(message({ botId: 'bot-2' }))).toBeNull()
    expect(controller.applyBotPositionUpdate(message({ stepId: 'step-2' }))).toBeNull()
  })

  it('setzt bei einer Ablehnung auf die bestätigte Position zurück', () => {
    const { controller } = createController()
    const rejected = new Position(0.4, 0.4)

    const position = controller.applyBotMoveRejected({
      strategyId: 'strategy-1',
      stepId: 'step-1',
      botId: 'bot-1',
      position: rejected,
      reason: 'invalid',
    })

    expect(position).toBe(rejected)
    expect(controller.getPosition()).toBe(rejected)
  })

  it('übernimmt Step-Positionen und blendet unplatzierte Bots aus', () => {
    const { controller } = createController()

    controller.applyStepPosition(new Position(0.2, 0.3))

    expect(controller.getPosition()?.x).toBeCloseTo(0.2)

    controller.applyStepPosition(null)

    expect(controller.getPosition()).toBeNull()
  })
})
