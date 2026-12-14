import type { BotCallout } from '../../application/models/BotCallout'
import type { BotMoveRejectedMessage } from '../../application/models/BotMoveRejectedMessage'
import type { BotPositionUpdatedMessage } from '../../application/models/BotPositionUpdatedMessage'
import type { MoveBotMessage } from '../../application/models/MoveBotMessage'
import type { MovePlayerMessage } from '../../application/models/MovePlayerMessage'
import type { PlayerCallout } from '../../application/models/PlayerCallout'
import type { PlayerMoveRejectedMessage } from '../../application/models/PlayerMoveRejectedMessage'
import type { PlayerPositionUpdatedMessage } from '../../application/models/PlayerPositionUpdatedMessage'
import type { StrategyRealtimePort } from '../../application/ports/StrategyRealtimePort'

/**
 * Lokaler Ersatz-Port für den Editor ohne Strategie-Kontext. Er spiegelt
 * finale Bewegungen als bestätigte Server-Nachricht zurück, damit der lokale
 * Zustand denselben Weg wie im verbundenen Betrieb nimmt.
 */
export class OfflineStrategyRealtimeAdapter implements StrategyRealtimePort {
  private readonly updatedListeners = new Set<(message: PlayerPositionUpdatedMessage) => void>()
  private readonly rejectedListeners = new Set<(message: PlayerMoveRejectedMessage) => void>()
  private readonly botUpdatedListeners = new Set<(message: BotPositionUpdatedMessage) => void>()
  private readonly botRejectedListeners = new Set<(message: BotMoveRejectedMessage) => void>()

  connect(): void {}

  disconnect(): void {}

  joinStrategy(_strategyId: string): void {}

  leaveStrategy(_strategyId: string): void {}

  movePlayer(_message: MovePlayerMessage): void {}

  commitPlayerMove(message: MovePlayerMessage): void {
    queueMicrotask(() => {
      const update: PlayerPositionUpdatedMessage = {
        ...message,
        callout: null,
        calloutMatchType: null,
        confirmed: true,
      }

      for (const listener of this.updatedListeners) {
        listener(update)
      }
    })
  }

  requestPlayerCallout(_message: MovePlayerMessage): Promise<PlayerCallout | null> {
    return Promise.resolve(null)
  }

  onPlayerPositionUpdated(listener: (message: PlayerPositionUpdatedMessage) => void): () => void {
    this.updatedListeners.add(listener)

    return () => {
      this.updatedListeners.delete(listener)
    }
  }

  onPlayerMoveRejected(listener: (message: PlayerMoveRejectedMessage) => void): () => void {
    this.rejectedListeners.add(listener)

    return () => {
      this.rejectedListeners.delete(listener)
    }
  }

  moveBot(_message: MoveBotMessage): void {}

  commitBotMove(message: MoveBotMessage): void {
    queueMicrotask(() => {
      const update: BotPositionUpdatedMessage = {
        ...message,
        callout: null,
        calloutMatchType: null,
        confirmed: true,
      }

      for (const listener of this.botUpdatedListeners) {
        listener(update)
      }
    })
  }

  requestBotCallout(_message: MoveBotMessage): Promise<BotCallout | null> {
    return Promise.resolve(null)
  }

  onBotPositionUpdated(listener: (message: BotPositionUpdatedMessage) => void): () => void {
    this.botUpdatedListeners.add(listener)

    return () => {
      this.botUpdatedListeners.delete(listener)
    }
  }

  onBotMoveRejected(listener: (message: BotMoveRejectedMessage) => void): () => void {
    this.botRejectedListeners.add(listener)

    return () => {
      this.botRejectedListeners.delete(listener)
    }
  }

  onStrategyUpdated(_listener: (strategyId: string) => void): () => void {
    return () => undefined
  }
}
