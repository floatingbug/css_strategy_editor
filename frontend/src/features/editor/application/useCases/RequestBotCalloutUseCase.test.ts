import { describe, expect, it, vi } from 'vitest'

import { Position } from '../../domain/valueObjects/Position'
import type { StrategyRealtimePort } from '../ports/StrategyRealtimePort'
import { RequestBotCalloutUseCase } from './RequestBotCalloutUseCase'

function createPort() {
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
    moveBot: vi.fn(),
    commitBotMove: vi.fn(),
    onBotPositionUpdated: vi.fn(() => () => undefined),
    onBotMoveRejected: vi.fn(() => () => undefined),
    requestBotCallout,
  }

  return { port, requestBotCallout }
}

describe('RequestBotCalloutUseCase', () => {
  it('fragt den Callout über den Realtime-Port ab', async () => {
    const { port, requestBotCallout } = createPort()
    const useCase = new RequestBotCalloutUseCase(port, 'strategy-1', 'step-1')
    const position = new Position(0.25, 0.75)

    await useCase.execute('bot-1', position)

    expect(requestBotCallout).toHaveBeenCalledWith({
      strategyId: 'strategy-1',
      stepId: 'step-1',
      botId: 'bot-1',
      position,
    })
  })
})
