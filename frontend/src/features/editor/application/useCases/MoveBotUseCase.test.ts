import { describe, expect, it, vi } from 'vitest'

import { Position } from '../../domain/valueObjects/Position'
import type { StrategyRealtimePort } from '../ports/StrategyRealtimePort'
import { MoveBotUseCase } from './MoveBotUseCase'

function createPort() {
  const moveBot = vi.fn()
  const commitBotMove = vi.fn()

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
    requestBotCallout: vi.fn(async () => null),
    onBotPositionUpdated: vi.fn(() => () => undefined),
    onBotMoveRejected: vi.fn(() => () => undefined),
  }

  return { port, moveBot, commitBotMove }
}

describe('MoveBotUseCase', () => {
  it('sendet eine Vorschau mit Strategie-, Schritt- und Bot-ID', () => {
    const { port, moveBot } = createPort()
    const useCase = new MoveBotUseCase(port, 'strategy-1', 'step-1')
    const position = new Position(0.2, 0.3)

    expect(useCase.preview('bot-1', position)).toBe(true)
    expect(moveBot).toHaveBeenCalledWith({
      strategyId: 'strategy-1',
      stepId: 'step-1',
      botId: 'bot-1',
      position,
    })
  })

  it('drosselt Vorschauen pro Bot', () => {
    const { port, moveBot } = createPort()
    let now = 1000
    const useCase = new MoveBotUseCase(port, 'strategy-1', 'step-1', () => now)

    expect(useCase.preview('bot-1', new Position(0.2, 0.3))).toBe(true)
    expect(useCase.preview('bot-2', new Position(0.2, 0.3))).toBe(true)

    now += 20
    expect(useCase.preview('bot-1', new Position(0.3, 0.4))).toBe(false)
    expect(useCase.preview('bot-2', new Position(0.3, 0.4))).toBe(false)
    expect(moveBot).toHaveBeenCalledTimes(2)

    now += 20
    expect(useCase.preview('bot-1', new Position(0.4, 0.5))).toBe(true)
    expect(moveBot).toHaveBeenCalledTimes(3)
  })

  it('sendet den Commit immer sofort', () => {
    const { port, commitBotMove } = createPort()
    const useCase = new MoveBotUseCase(port, 'strategy-1', 'step-1')
    const position = new Position(0.7, 0.8)

    useCase.preview('bot-1', new Position(0.2, 0.3))
    useCase.commit('bot-1', position)

    expect(commitBotMove).toHaveBeenCalledWith({
      strategyId: 'strategy-1',
      stepId: 'step-1',
      botId: 'bot-1',
      position,
    })
  })

  it('nutzt nach einem Step-Wechsel die neue Schritt-ID', () => {
    const { port, moveBot } = createPort()
    const useCase = new MoveBotUseCase(port, 'strategy-1', 'step-1')

    useCase.setStepId('step-2')
    useCase.preview('bot-1', new Position(0.2, 0.3))

    expect(moveBot).toHaveBeenCalledWith(
      expect.objectContaining({ stepId: 'step-2', botId: 'bot-1' }),
    )
  })
})
