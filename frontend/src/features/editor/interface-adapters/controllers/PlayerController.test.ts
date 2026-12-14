import { beforeEach, describe, expect, it, vi } from 'vitest'
import { Point } from 'pixi.js'

import type { MovePlayerMessage } from '../../application/models/MovePlayerMessage'
import type { PlayerCallout } from '../../application/models/PlayerCallout'
import type { PlayerPositionUpdatedMessage } from '../../application/models/PlayerPositionUpdatedMessage'
import type { StrategyRealtimePort } from '../../application/ports/StrategyRealtimePort'
import { ApplyPlayerPositionUpdateUseCase } from '../../application/useCases/ApplyPlayerPositionUpdateUseCase'
import { MovePlayerUseCase } from '../../application/useCases/MovePlayerUseCase'
import { RequestPlayerCalloutUseCase } from '../../application/useCases/RequestPlayerCalloutUseCase'
import { Player } from '../../domain/entities/player/Player'
import { Position } from '../../domain/valueObjects/Position'
import { MapViewport } from '../../canvas/pixi/MapViewport'
import { PlayerController } from './PlayerController'

const viewport = new MapViewport(800, 450, 2048, 2048)

function createPort() {
  const movePlayer = vi.fn()
  const commitPlayerMove = vi.fn()
  const requestPlayerCallout = vi.fn(
    async (_message: MovePlayerMessage): Promise<PlayerCallout | null> => null,
  )
  const port: StrategyRealtimePort = {
    connect: vi.fn(),
    disconnect: vi.fn(),
    joinStrategy: vi.fn(),
    leaveStrategy: vi.fn(),
    movePlayer,
    commitPlayerMove,
    onPlayerPositionUpdated: vi.fn(() => () => undefined),
    onPlayerMoveRejected: vi.fn(() => () => undefined),
    onStrategyUpdated: vi.fn(() => () => undefined),
    moveBot: vi.fn(),
    commitBotMove: vi.fn(),
    requestBotCallout: vi.fn(async () => null),
    onBotPositionUpdated: vi.fn(() => () => undefined),
    onBotMoveRejected: vi.fn(() => () => undefined),
    requestPlayerCallout,
  }

  return { port, movePlayer, commitPlayerMove, requestPlayerCallout }
}

function createController(initialPosition: Position | null = new Position(0.5, 0.5)) {
  const { port, movePlayer, commitPlayerMove, requestPlayerCallout } = createPort()
  const player = new Player('player-1', 'Entry', 'de_test', initialPosition)
  const applyUseCase = new ApplyPlayerPositionUpdateUseCase('strategy-1', 'step-1')
  let now = 0
  const moveUseCase = new MovePlayerUseCase(port, 'strategy-1', 'step-1', () => (now += 100))
  const requestCalloutUseCase = new RequestPlayerCalloutUseCase(port, 'strategy-1', 'step-1')
  const onPlayerPositionChange = vi.fn()
  const controller = new PlayerController({
    player,
    movePlayerUseCase: moveUseCase,
    applyPlayerPositionUpdateUseCase: applyUseCase,
    requestPlayerCalloutUseCase: requestCalloutUseCase,
    onPlayerPositionChange,
  })

  return {
    controller,
    movePlayer,
    commitPlayerMove,
    requestPlayerCallout,
    onPlayerPositionChange,
  }
}

function message(
  overrides: Partial<PlayerPositionUpdatedMessage> = {},
): PlayerPositionUpdatedMessage {
  return {
    strategyId: 'strategy-1',
    stepId: 'step-1',
    playerId: 'player-1',
    position: new Position(0.2, 0.3),
    callout: null,
    calloutMatchType: null,
    confirmed: true,
    ...overrides,
  }
}

describe('PlayerController', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('liefert ID, Namen und Farbe des Spielers', () => {
    const { controller } = createController()

    expect(controller.playerId).toBe('player-1')
    expect(controller.playerName).toBe('Entry')
    expect(controller.playerColor).toBe('#f59e0b')
  })

  it('rechnet Pixi-Punkte um und sendet eine Vorschau', () => {
    const { controller, movePlayer } = createController()

    const result = controller.previewMove(new Point(400, 225), viewport)

    expect(result.x).toBeCloseTo(0.5)
    expect(result.y).toBeCloseTo(0.5)
    expect(movePlayer).toHaveBeenCalledWith({
      strategyId: 'strategy-1',
      stepId: 'step-1',
      playerId: 'player-1',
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
    const { controller, commitPlayerMove } = createController()

    controller.commitMove(new Point(400, 225), viewport)

    expect(commitPlayerMove).toHaveBeenCalledWith({
      strategyId: 'strategy-1',
      stepId: 'step-1',
      playerId: 'player-1',
      position: expect.any(Position),
    })
  })

  it('übernimmt eine bestätigte Serverposition und meldet die Änderung', () => {
    const { controller, onPlayerPositionChange } = createController()

    const change = controller.applyPlayerPositionUpdate(message({ callout: 'Middle' }))

    expect(change?.callout).toBe('Middle')
    expect(controller.getPosition()?.x).toBeCloseTo(0.2)
    expect(controller.getPosition()?.y).toBeCloseTo(0.3)
    expect(onPlayerPositionChange).toHaveBeenCalledWith({
      playerId: 'player-1',
      position: expect.any(Position),
      callout: 'Middle',
      calloutMatchType: null,
    })
  })

  it('meldet vorläufige Positionen nicht an die Darstellung', () => {
    const { controller, onPlayerPositionChange } = createController()

    controller.applyPlayerPositionUpdate(message({ confirmed: false }))

    expect(controller.getPosition()?.x).toBeCloseTo(0.2)
    expect(onPlayerPositionChange).not.toHaveBeenCalled()
  })

  it('meldet die Startposition ohne Callout', () => {
    const { controller, onPlayerPositionChange } = createController()

    controller.emitInitialPosition()

    expect(onPlayerPositionChange).toHaveBeenCalledWith({
      playerId: 'player-1',
      position: expect.any(Position),
      callout: null,
      calloutMatchType: null,
    })
  })

  it('fragt den Start-Callout über den Port ab', async () => {
    const { controller, requestPlayerCallout, onPlayerPositionChange } = createController()

    requestPlayerCallout.mockResolvedValue({
      strategyId: 'strategy-1',
      stepId: 'step-1',
      playerId: 'player-1',
      callout: 'BombsiteA',
      calloutMatchType: 'exact',
    })

    await controller.requestInitialCallout()

    expect(requestPlayerCallout).toHaveBeenCalledWith({
      strategyId: 'strategy-1',
      stepId: 'step-1',
      playerId: 'player-1',
      position: expect.any(Position),
    })
    expect(onPlayerPositionChange).toHaveBeenCalledWith({
      playerId: 'player-1',
      position: expect.any(Position),
      callout: 'BombsiteA',
      calloutMatchType: 'exact',
    })
  })

  it('springt bei einer Ablehnung auf die gelieferte Position zurück', () => {
    const { controller } = createController()

    controller.applyPlayerPositionUpdate(message({ position: new Position(0.2, 0.3) }))

    const position = controller.applyPlayerMoveRejected({
      strategyId: 'strategy-1',
      stepId: 'step-1',
      playerId: 'player-1',
      position: new Position(0.6, 0.7),
      reason: 'Conflict',
    })

    expect(position?.x).toBeCloseTo(0.6)
    expect(controller.getPosition()?.x).toBeCloseTo(0.6)
  })

  it('springt ohne Serverposition auf die letzte bestätigte Position zurück', () => {
    const { controller } = createController()

    controller.applyPlayerPositionUpdate(message({ position: new Position(0.2, 0.3) }))

    const position = controller.applyPlayerMoveRejected({
      strategyId: 'strategy-1',
      stepId: 'step-1',
      playerId: 'player-1',
      position: null,
      reason: 'Conflict',
    })

    expect(position?.x).toBeCloseTo(0.2)
    expect(controller.getPosition()?.x).toBeCloseTo(0.2)
  })

  it('setzt die Position aus dem angezeigten Schritt', () => {
    const { controller } = createController()
    const position = new Position(0.7, 0.3)

    controller.applyStepPosition(position)

    expect(controller.getPosition()).toBe(position)
    expect(controller.getConfirmedPosition()).toBe(position)
  })

  it('blendet die Position aus, wenn der Schritt keine enthält', () => {
    const { controller } = createController()

    controller.applyStepPosition(null)

    expect(controller.getPosition()).toBeNull()
    expect(controller.getConfirmedPosition()).toBeNull()
  })

  it('ignoriert Ablehnungen für andere Schritte', () => {
    const { controller } = createController()

    controller.applyPlayerPositionUpdate(message({ position: new Position(0.2, 0.3) }))

    const position = controller.applyPlayerMoveRejected({
      strategyId: 'strategy-1',
      stepId: 'step-2',
      playerId: 'player-1',
      position: new Position(0.9, 0.9),
      reason: 'Conflict',
    })

    expect(position?.x).toBeCloseTo(0.2)
    expect(controller.getPosition()?.x).toBeCloseTo(0.2)
  })
})
