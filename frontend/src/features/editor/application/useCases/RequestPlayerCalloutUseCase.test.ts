import { describe, expect, it, vi } from 'vitest'

import { Position } from '../../domain/valueObjects/Position'
import type { StrategyRealtimePort } from '../ports/StrategyRealtimePort'
import { RequestPlayerCalloutUseCase } from './RequestPlayerCalloutUseCase'

function createPort() {
  const requestPlayerCallout = vi.fn(async () => null)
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
    moveBot: vi.fn(),
    commitBotMove: vi.fn(),
    requestBotCallout: vi.fn(async () => null),
    onBotPositionUpdated: vi.fn(() => () => undefined),
    onBotMoveRejected: vi.fn(() => () => undefined),
    requestPlayerCallout,
  }

  return { port, requestPlayerCallout }
}

describe('RequestPlayerCalloutUseCase', () => {
  it('fragt den Callout über den Realtime-Port ab', async () => {
    const { port, requestPlayerCallout } = createPort()
    const useCase = new RequestPlayerCalloutUseCase(port, 'strategy-1', 'step-1')
    const position = new Position(0.25, 0.75)

    await useCase.execute('player-1', position)

    expect(requestPlayerCallout).toHaveBeenCalledWith({
      strategyId: 'strategy-1',
      stepId: 'step-1',
      playerId: 'player-1',
      position,
    })
  })
})
