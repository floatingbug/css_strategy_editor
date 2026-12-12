import { describe, expect, it, vi } from 'vitest'

import { Position } from '../../domain/valueObjects/Position'
import type { StrategyRealtimePort } from '../ports/StrategyRealtimePort'
import type { PlayerMoveContext } from '../models/PlayerMoveContext'
import { MovePlayerUseCase } from './MovePlayerUseCase'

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

describe('MovePlayerUseCase', () => {
  it('sendet eine Vorschau mit Kontext über den Port', () => {
    const { port, movePlayer } = createPort()
    const useCase = new MovePlayerUseCase(port, context)
    const position = new Position(0.2, 0.3)

    expect(useCase.preview(position)).toBe(true)
    expect(movePlayer).toHaveBeenCalledWith({
      strategyId: 'strategy-1',
      stepId: 'step-1',
      playerId: 'player-1',
      position,
    })
  })

  it('drosselt Vorschauen auf eine feste Frequenz', () => {
    const { port, movePlayer } = createPort()
    let now = 1000
    const useCase = new MovePlayerUseCase(port, context, () => now)

    expect(useCase.preview(new Position(0.2, 0.3))).toBe(true)

    now += 20
    expect(useCase.preview(new Position(0.3, 0.4))).toBe(false)
    expect(movePlayer).toHaveBeenCalledTimes(1)

    now += 20
    expect(useCase.preview(new Position(0.4, 0.5))).toBe(true)
    expect(movePlayer).toHaveBeenCalledTimes(2)
  })

  it('sendet den Commit immer sofort', () => {
    const { port, commitPlayerMove } = createPort()
    const useCase = new MovePlayerUseCase(port, context)
    const position = new Position(0.7, 0.8)

    useCase.preview(new Position(0.2, 0.3))
    useCase.commit(position)

    expect(commitPlayerMove).toHaveBeenCalledWith({
      strategyId: 'strategy-1',
      stepId: 'step-1',
      playerId: 'player-1',
      position,
    })
  })
})
