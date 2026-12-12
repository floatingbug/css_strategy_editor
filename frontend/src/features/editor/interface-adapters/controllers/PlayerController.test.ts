import { beforeEach, describe, expect, it, vi } from 'vitest'
import { Point } from 'pixi.js'

import type { PlayerMoveContext } from '../../application/models/MovePlayerMessage'
import type { PlayerPositionUpdatedMessage } from '../../application/models/PlayerPositionUpdatedMessage'
import type { StrategyRealtimePort } from '../../application/ports/StrategyRealtimePort'
import { ApplyPlayerPositionUpdateUseCase } from '../../application/useCases/ApplyPlayerPositionUpdateUseCase'
import { MovePlayerUseCase } from '../../application/useCases/MovePlayerUseCase'
import { Player } from '../../domain/entities/player/Player'
import { Position } from '../../domain/valueObjects/Position'
import { MapViewport } from '../../editor/pixi/MapViewport'
import { PlayerController } from './PlayerController'

const viewport = new MapViewport(800, 450, 2048, 2048)
const context: PlayerMoveContext = {
  strategyId: 'strategy-1',
  stepId: 'step-1',
  playerId: 'player-1',
}

function createPort() {
  const movePlayer = vi.fn()
  const commitPlayerMove = vi.fn()
  const port: StrategyRealtimePort = {
    connect: vi.fn(),
    disconnect: vi.fn(),
    joinStrategy: vi.fn(),
    leaveStrategy: vi.fn(),
    movePlayer,
    commitPlayerMove,
    onPlayerPositionUpdated: vi.fn(() => () => undefined),
    onPlayerMoveRejected: vi.fn(() => () => undefined),
    requestPlayerCallout: vi.fn(async () => null),
  }

  return { port, movePlayer, commitPlayerMove }
}

function createController(initialPosition: Position | null = new Position(0.5, 0.5)) {
  const { port, movePlayer, commitPlayerMove } = createPort()
  const player = new Player('player-1', 'de_test', initialPosition)
  const applyUseCase = new ApplyPlayerPositionUpdateUseCase(player, context)
  let now = 0
  const moveUseCase = new MovePlayerUseCase(port, context, () => (now += 100))
  const onPlayerPositionChange = vi.fn()
  const controller = new PlayerController({
    movePlayerUseCase: moveUseCase,
    applyPlayerPositionUpdateUseCase: applyUseCase,
    onPlayerPositionChange,
  })

  return { controller, movePlayer, commitPlayerMove, onPlayerPositionChange }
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
