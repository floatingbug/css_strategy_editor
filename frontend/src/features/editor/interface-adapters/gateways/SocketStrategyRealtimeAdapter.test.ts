import { describe, expect, it, vi } from 'vitest'

import { Position } from '../../domain/valueObjects/Position'
import { SocketStrategyRealtimeAdapter } from './SocketStrategyRealtimeAdapter'
import type { SocketClient } from '../socketio/SocketClient'
import { SocketEvent } from '../socketio/SocketEvent'

function createClient(connected = false) {
  const handlers = new Map<string, (payload: never) => void>()
  const connectHandlers = new Set<() => void>()

  const client = {
    connected,
    connect: vi.fn(),
    disconnect: vi.fn(),
    emit: vi.fn((event: string, ...args: unknown[]) => {
      if (event === SocketEvent.PlayerCalloutRequest || event === SocketEvent.BotCalloutRequest) {
        const ack = args[args.length - 1]

        if (typeof ack === 'function') {
          ;(
            ack as (response: {
              callout: string | null
              calloutMatchType: 'exact' | 'nearest' | null
            }) => void
          )({ callout: 'BombsiteA', calloutMatchType: 'exact' })
        }

        return
      }

      if (event !== SocketEvent.JoinStrategy) {
        return
      }

      const ack = args[args.length - 1]

      if (typeof ack === 'function') {
        ;(ack as (response: { ok: boolean }) => void)({ ok: true })
      }
    }),
    on: vi.fn((event: string, listener: (payload: never) => void) => {
      handlers.set(event, listener)

      return () => {
        handlers.delete(event)
      }
    }),
    onConnect: vi.fn((listener: () => void) => {
      connectHandlers.add(listener)

      return () => {
        connectHandlers.delete(listener)
      }
    }),
  } as unknown as SocketClient

  return { client, handlers, connectHandlers }
}

const message = {
  strategyId: 'strategy-1',
  stepId: 'step-1',
  playerId: 'player-1',
  position: new Position(0.2, 0.3),
}

const botMessage = {
  strategyId: 'strategy-1',
  stepId: 'step-1',
  botId: 'bot-1',
  position: new Position(0.2, 0.3),
}

describe('SocketStrategyRealtimeAdapter', () => {
  it('übersetzt Positionen in Socket-Nachrichten', () => {
    const { client } = createClient()
    const adapter = new SocketStrategyRealtimeAdapter(client, 'strategy-1')

    adapter.joinStrategy('strategy-1')
    adapter.movePlayer(message)
    adapter.commitPlayerMove(message)
    adapter.leaveStrategy('strategy-1')

    expect(client.emit).toHaveBeenNthCalledWith(
      1,
      SocketEvent.JoinStrategy,
      { strategyId: 'strategy-1' },
      expect.any(Function),
    )
    expect(client.emit).toHaveBeenNthCalledWith(2, SocketEvent.PlayerMove, {
      strategyId: 'strategy-1',
      stepId: 'step-1',
      playerId: 'player-1',
      position: { x: 0.2, y: 0.3 },
    })
    expect(client.emit).toHaveBeenNthCalledWith(3, SocketEvent.PlayerMoveEnd, {
      strategyId: 'strategy-1',
      stepId: 'step-1',
      playerId: 'player-1',
      position: { x: 0.2, y: 0.3 },
    })
    expect(client.emit).toHaveBeenNthCalledWith(4, SocketEvent.LeaveStrategy, {
      strategyId: 'strategy-1',
    })
  })

  it('meldet Strategie-Updates aus dem Room', () => {
    const { client, handlers } = createClient()
    const adapter = new SocketStrategyRealtimeAdapter(client, 'strategy-1')
    const listener = vi.fn()

    const unsubscribe = adapter.onStrategyUpdated(listener)

    handlers.get(SocketEvent.StrategyUpdated)?.({ strategyId: 'strategy-1' } as never)

    expect(listener).toHaveBeenCalledWith('strategy-1')

    unsubscribe()

    expect(handlers.has(SocketEvent.StrategyUpdated)).toBe(false)
  })

  it('verbindet und tritt dem Room nach dem Connect bei', () => {
    const { client, connectHandlers } = createClient(false)
    const adapter = new SocketStrategyRealtimeAdapter(client, 'strategy-1')

    adapter.connect()

    expect(client.connect).toHaveBeenCalledTimes(1)
    expect(client.emit).not.toHaveBeenCalled()

    for (const listener of connectHandlers) {
      listener()
    }

    expect(client.emit).toHaveBeenCalledWith(
      SocketEvent.JoinStrategy,
      { strategyId: 'strategy-1' },
      expect.any(Function),
    )
  })

  it('tritt einem bereits verbundenen Client sofort bei', () => {
    const { client } = createClient(true)
    const adapter = new SocketStrategyRealtimeAdapter(client, 'strategy-1')

    adapter.connect()

    expect(client.emit).toHaveBeenCalledWith(
      SocketEvent.JoinStrategy,
      { strategyId: 'strategy-1' },
      expect.any(Function),
    )
  })

  it('verwirft Vorschauen und puffert den Commit bis zum Beitritt', () => {
    const { client } = createClient()
    const adapter = new SocketStrategyRealtimeAdapter(client, 'strategy-1')

    adapter.movePlayer(message)
    adapter.commitPlayerMove(message)

    expect(client.emit).not.toHaveBeenCalled()

    adapter.joinStrategy('strategy-1')

    expect(client.emit).toHaveBeenNthCalledWith(
      1,
      SocketEvent.JoinStrategy,
      { strategyId: 'strategy-1' },
      expect.any(Function),
    )
    expect(client.emit).toHaveBeenNthCalledWith(2, SocketEvent.PlayerMoveEnd, {
      strategyId: 'strategy-1',
      stepId: 'step-1',
      playerId: 'player-1',
      position: { x: 0.2, y: 0.3 },
    })

    adapter.movePlayer(message)

    expect(client.emit).toHaveBeenNthCalledWith(3, SocketEvent.PlayerMove, {
      strategyId: 'strategy-1',
      stepId: 'step-1',
      playerId: 'player-1',
      position: { x: 0.2, y: 0.3 },
    })
  })

  it('fragt den Callout nach dem Beitritt per Ack ab', async () => {
    const { client } = createClient()
    const adapter = new SocketStrategyRealtimeAdapter(client, 'strategy-1')

    adapter.joinStrategy('strategy-1')

    const result = await adapter.requestPlayerCallout(message)

    expect(client.emit).toHaveBeenCalledWith(
      SocketEvent.PlayerCalloutRequest,
      {
        strategyId: 'strategy-1',
        stepId: 'step-1',
        playerId: 'player-1',
        position: { x: 0.2, y: 0.3 },
      },
      expect.any(Function),
    )
    expect(result).toEqual({
      strategyId: 'strategy-1',
      stepId: 'step-1',
      playerId: 'player-1',
      callout: 'BombsiteA',
      calloutMatchType: 'exact',
    })
  })

  it('puffert eine Callout-Anfrage bis zum Beitritt', async () => {
    const { client } = createClient()
    const adapter = new SocketStrategyRealtimeAdapter(client, 'strategy-1')

    const pending = adapter.requestPlayerCallout(message)

    expect(client.emit).not.toHaveBeenCalled()

    adapter.joinStrategy('strategy-1')

    await expect(pending).resolves.toEqual({
      strategyId: 'strategy-1',
      stepId: 'step-1',
      playerId: 'player-1',
      callout: 'BombsiteA',
      calloutMatchType: 'exact',
    })
  })

  it('übersetzt empfangene Positionsänderungen', () => {
    const { client, handlers } = createClient()
    const adapter = new SocketStrategyRealtimeAdapter(client, 'strategy-1')
    const listener = vi.fn()

    adapter.onPlayerPositionUpdated(listener)

    const handler = handlers.get(SocketEvent.PlayerPositionUpdated)!
    handler({
      strategyId: 'strategy-1',
      stepId: 'step-1',
      playerId: 'player-1',
      position: { x: 0.4, y: 0.6 },
      callout: 'Middle',
      calloutMatchType: 'nearest',
      confirmed: true,
    } as never)

    expect(listener).toHaveBeenCalledWith({
      strategyId: 'strategy-1',
      stepId: 'step-1',
      playerId: 'player-1',
      position: expect.any(Position),
      callout: 'Middle',
      calloutMatchType: 'nearest',
      confirmed: true,
    })
  })

  it('übersetzt Ablehnungen mit und ohne Serverposition', () => {
    const { client, handlers } = createClient()
    const adapter = new SocketStrategyRealtimeAdapter(client, 'strategy-1')
    const listener = vi.fn()

    adapter.onPlayerMoveRejected(listener)

    const handler = handlers.get(SocketEvent.PlayerMoveRejected)!

    handler({
      strategyId: 'strategy-1',
      stepId: 'step-1',
      playerId: 'player-1',
      position: null,
      reason: 'Conflict',
    } as never)
    handler({
      strategyId: 'strategy-1',
      stepId: 'step-1',
      playerId: 'player-1',
      position: { x: 0.1, y: 0.2 },
      reason: 'Conflict',
    } as never)

    expect(listener).toHaveBeenNthCalledWith(1, expect.objectContaining({ position: null }))
    expect(listener).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({ position: expect.any(Position) }),
    )
  })

  it('übersetzt Bot-Bewegungen und puffert den Commit bis zum Beitritt', () => {
    const { client } = createClient()
    const adapter = new SocketStrategyRealtimeAdapter(client, 'strategy-1')

    adapter.moveBot(botMessage)
    adapter.commitBotMove(botMessage)

    expect(client.emit).not.toHaveBeenCalled()

    adapter.joinStrategy('strategy-1')

    expect(client.emit).toHaveBeenNthCalledWith(2, SocketEvent.BotMoveEnd, {
      strategyId: 'strategy-1',
      stepId: 'step-1',
      botId: 'bot-1',
      position: { x: 0.2, y: 0.3 },
    })

    adapter.moveBot(botMessage)

    expect(client.emit).toHaveBeenNthCalledWith(3, SocketEvent.BotMove, {
      strategyId: 'strategy-1',
      stepId: 'step-1',
      botId: 'bot-1',
      position: { x: 0.2, y: 0.3 },
    })
  })

  it('fragt den Bot-Callout nach dem Beitritt per Ack ab', async () => {
    const { client } = createClient()
    const adapter = new SocketStrategyRealtimeAdapter(client, 'strategy-1')

    adapter.joinStrategy('strategy-1')

    const result = await adapter.requestBotCallout(botMessage)

    expect(client.emit).toHaveBeenCalledWith(
      SocketEvent.BotCalloutRequest,
      {
        strategyId: 'strategy-1',
        stepId: 'step-1',
        botId: 'bot-1',
        position: { x: 0.2, y: 0.3 },
      },
      expect.any(Function),
    )
    expect(result).toEqual({
      strategyId: 'strategy-1',
      stepId: 'step-1',
      botId: 'bot-1',
      callout: 'BombsiteA',
      calloutMatchType: 'exact',
    })
  })

  it('übersetzt empfangene Bot-Positionsänderungen', () => {
    const { client, handlers } = createClient()
    const adapter = new SocketStrategyRealtimeAdapter(client, 'strategy-1')
    const listener = vi.fn()

    adapter.onBotPositionUpdated(listener)

    handlers.get(SocketEvent.BotPositionUpdated)!({
      strategyId: 'strategy-1',
      stepId: 'step-1',
      botId: 'bot-1',
      position: { x: 0.4, y: 0.6 },
      callout: 'Middle',
      calloutMatchType: 'nearest',
      confirmed: false,
    } as never)

    expect(listener).toHaveBeenCalledWith({
      strategyId: 'strategy-1',
      stepId: 'step-1',
      botId: 'bot-1',
      position: expect.any(Position),
      callout: 'Middle',
      calloutMatchType: 'nearest',
      confirmed: false,
    })
  })

  it('übersetzt Bot-Ablehnungen mit und ohne Serverposition', () => {
    const { client, handlers } = createClient()
    const adapter = new SocketStrategyRealtimeAdapter(client, 'strategy-1')
    const listener = vi.fn()

    adapter.onBotMoveRejected(listener)

    const handler = handlers.get(SocketEvent.BotMoveRejected)!

    handler({
      strategyId: 'strategy-1',
      stepId: 'step-1',
      botId: 'bot-1',
      position: null,
      reason: 'Conflict',
    } as never)
    handler({
      strategyId: 'strategy-1',
      stepId: 'step-1',
      botId: 'bot-1',
      position: { x: 0.1, y: 0.2 },
      reason: 'Conflict',
    } as never)

    expect(listener).toHaveBeenNthCalledWith(1, expect.objectContaining({ position: null }))
    expect(listener).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({ position: expect.any(Position) }),
    )
  })

  it('verlässt den Room und trennt die Verbindung', () => {
    const { client, connectHandlers } = createClient(true)
    const adapter = new SocketStrategyRealtimeAdapter(client, 'strategy-1')

    adapter.connect()
    adapter.disconnect()

    expect(client.emit).toHaveBeenCalledWith(SocketEvent.LeaveStrategy, {
      strategyId: 'strategy-1',
    })
    expect(connectHandlers.size).toBe(0)
    expect(client.disconnect).toHaveBeenCalledTimes(1)
  })
})
