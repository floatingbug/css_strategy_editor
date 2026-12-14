import { describe, expect, it, vi } from 'vitest'

import { Position } from '../../domain/valueObjects/Position'
import type { StrategyRealtimePort } from '../ports/StrategyRealtimePort'
import { MovePlayerUseCase } from './MovePlayerUseCase'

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
    onStrategyUpdated: vi.fn(() => () => undefined),
    moveBot: vi.fn(),
    commitBotMove: vi.fn(),
    requestBotCallout: vi.fn(async () => null),
    onBotPositionUpdated: vi.fn(() => () => undefined),
    onBotMoveRejected: vi.fn(() => () => undefined),
    requestPlayerCallout: vi.fn(async () => null),
  }

  return { port, movePlayer, commitPlayerMove }
}

describe('MovePlayerUseCase', () => {
  it('sendet eine Vorschau mit Strategie-, Schritt- und Spieler-ID', () => {
    const { port, movePlayer } = createPort()
    const useCase = new MovePlayerUseCase(port, 'strategy-1', 'step-1')
    const position = new Position(0.2, 0.3)

    expect(useCase.preview('player-1', position)).toBe(true)
    expect(movePlayer).toHaveBeenCalledWith({
      strategyId: 'strategy-1',
      stepId: 'step-1',
      playerId: 'player-1',
      position,
    })
  })

  it('drosselt Vorschauen pro Spieler', () => {
    const { port, movePlayer } = createPort()
    let now = 1000
    const useCase = new MovePlayerUseCase(port, 'strategy-1', 'step-1', () => now)

    expect(useCase.preview('player-1', new Position(0.2, 0.3))).toBe(true)
    expect(useCase.preview('player-2', new Position(0.2, 0.3))).toBe(true)

    now += 20
    expect(useCase.preview('player-1', new Position(0.3, 0.4))).toBe(false)
    expect(useCase.preview('player-2', new Position(0.3, 0.4))).toBe(false)
    expect(movePlayer).toHaveBeenCalledTimes(2)

    now += 20
    expect(useCase.preview('player-1', new Position(0.4, 0.5))).toBe(true)
    expect(movePlayer).toHaveBeenCalledTimes(3)
  })

  it('sendet den Commit immer sofort', () => {
    const { port, commitPlayerMove } = createPort()
    const useCase = new MovePlayerUseCase(port, 'strategy-1', 'step-1')
    const position = new Position(0.7, 0.8)

    useCase.preview('player-1', new Position(0.2, 0.3))
    useCase.commit('player-1', position)

    expect(commitPlayerMove).toHaveBeenCalledWith({
      strategyId: 'strategy-1',
      stepId: 'step-1',
      playerId: 'player-1',
      position,
    })
  })

  it('verwendet nach einem Step-Wechsel die neue Schritt-ID', () => {
    const { port, commitPlayerMove } = createPort()
    const useCase = new MovePlayerUseCase(port, 'strategy-1', 'step-1')

    useCase.setStepId('step-2')
    useCase.commit('player-1', new Position(0.7, 0.8))

    expect(commitPlayerMove).toHaveBeenCalledWith(expect.objectContaining({ stepId: 'step-2' }))
  })
})
