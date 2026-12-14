import { describe, expect, it, vi } from 'vitest'

import { Position } from '../../domain/valueObjects/Position'
import { OfflineStrategyRealtimeAdapter } from './OfflineStrategyRealtimeAdapter'

const message = {
  strategyId: 'offline',
  stepId: 'offline',
  playerId: 'player-1',
  position: new Position(0.2, 0.3),
}

describe('OfflineStrategyRealtimeAdapter', () => {
  it('spiegelt einen Commit als bestätigte Nachricht zurück', async () => {
    const adapter = new OfflineStrategyRealtimeAdapter()
    const listener = vi.fn()

    adapter.onPlayerPositionUpdated(listener)
    adapter.commitPlayerMove(message)

    expect(listener).not.toHaveBeenCalled()

    await Promise.resolve()

    expect(listener).toHaveBeenCalledWith({
      ...message,
      callout: null,
      calloutMatchType: null,
      confirmed: true,
    })
  })

  it('sendet keine Vorschau-Nachrichten', async () => {
    const adapter = new OfflineStrategyRealtimeAdapter()
    const listener = vi.fn()

    adapter.onPlayerPositionUpdated(listener)
    adapter.movePlayer(message)

    await Promise.resolve()

    expect(listener).not.toHaveBeenCalled()
  })

  it('entfernt Listener beim Abmelden', async () => {
    const adapter = new OfflineStrategyRealtimeAdapter()
    const listener = vi.fn()
    const unsubscribe = adapter.onPlayerPositionUpdated(listener)

    unsubscribe()
    adapter.commitPlayerMove(message)

    await Promise.resolve()

    expect(listener).not.toHaveBeenCalled()
  })

  it('liefert offline keinen Callout', async () => {
    const adapter = new OfflineStrategyRealtimeAdapter()

    await expect(adapter.requestPlayerCallout(message)).resolves.toBeNull()
  })

  it('spiegelt einen Bot-Commit als bestätigte Nachricht zurück', async () => {
    const adapter = new OfflineStrategyRealtimeAdapter()
    const listener = vi.fn()
    const botMessage = {
      strategyId: 'offline',
      stepId: 'offline',
      botId: 'bot-1',
      position: new Position(0.4, 0.5),
    }

    adapter.onBotPositionUpdated(listener)
    adapter.commitBotMove(botMessage)

    expect(listener).not.toHaveBeenCalled()

    await Promise.resolve()

    expect(listener).toHaveBeenCalledWith({
      ...botMessage,
      callout: null,
      calloutMatchType: null,
      confirmed: true,
    })
  })

  it('liefert offline keinen Bot-Callout', async () => {
    const adapter = new OfflineStrategyRealtimeAdapter()

    await expect(
      adapter.requestBotCallout({
        strategyId: 'offline',
        stepId: 'offline',
        botId: 'bot-1',
        position: new Position(0.4, 0.5),
      }),
    ).resolves.toBeNull()
  })
})
