import type { BotCallout } from '../../application/models/BotCallout'
import type { BotMoveRejectedMessage } from '../../application/models/BotMoveRejectedMessage'
import type { BotPositionUpdatedMessage } from '../../application/models/BotPositionUpdatedMessage'
import type { MoveBotMessage } from '../../application/models/MoveBotMessage'
import type { MovePlayerMessage } from '../../application/models/MovePlayerMessage'
import type { PlayerCallout } from '../../application/models/PlayerCallout'
import type { PlayerMoveRejectedMessage } from '../../application/models/PlayerMoveRejectedMessage'
import type { PlayerPositionUpdatedMessage } from '../../application/models/PlayerPositionUpdatedMessage'
import type { StrategyRealtimePort } from '../../application/ports/StrategyRealtimePort'
import { Position } from '../../domain/valueObjects/Position'
import type { SocketClient } from '../socketio/SocketClient'
import { SocketEvent } from '../socketio/SocketEvent'
import type {
  SocketBotMove,
  SocketBotMoveRejected,
  SocketBotPositionUpdated,
  SocketPlayerMove,
  SocketPlayerMoveRejected,
  SocketPlayerPositionUpdated,
  SocketPosition,
  SocketStrategyUpdated,
} from '../socketio/SocketEvent'

function toSocketPosition(position: Position): SocketPosition {
  return { x: position.x, y: position.y }
}

function toSocketPlayerMessage(message: MovePlayerMessage): SocketPlayerMove {
  return {
    strategyId: message.strategyId,
    stepId: message.stepId,
    playerId: message.playerId,
    position: toSocketPosition(message.position),
  }
}

function toSocketBotMessage(message: MoveBotMessage): SocketBotMove {
  return {
    strategyId: message.strategyId,
    stepId: message.stepId,
    botId: message.botId,
    position: toSocketPosition(message.position),
  }
}

/**
 * Übersetzt Application-Aufrufe in Socket.IO-Nachrichten und empfangene
 * Nachrichten zurück in Application-Modelle.
 */
export class SocketStrategyRealtimeAdapter implements StrategyRealtimePort {
  private unsubscribeConnect: (() => void) | null = null
  private joined = false
  private pendingCommit: MovePlayerMessage | null = null
  private pendingBotCommit: MoveBotMessage | null = null
  private pendingCallouts: Array<{
    readonly message: MovePlayerMessage
    readonly resolve: (value: PlayerCallout | null) => void
  }> = []
  private pendingBotCallouts: Array<{
    readonly message: MoveBotMessage
    readonly resolve: (value: BotCallout | null) => void
  }> = []

  constructor(
    private readonly client: SocketClient,
    private readonly strategyId: string,
  ) {}

  connect(): void {
    if (!this.unsubscribeConnect) {
      this.unsubscribeConnect = this.client.onConnect(() => {
        this.joinStrategy(this.strategyId)
      })
    }

    if (this.client.connected) {
      this.joinStrategy(this.strategyId)
    }

    this.client.connect()
  }

  disconnect(): void {
    this.joined = false
    this.pendingCommit = null
    this.pendingBotCommit = null
    this.resolvePendingCallouts(null)
    this.resolvePendingBotCallouts(null)
    this.leaveStrategy(this.strategyId)
    this.unsubscribeConnect?.()
    this.unsubscribeConnect = null
    this.client.disconnect()
  }

  joinStrategy(strategyId: string): void {
    this.joined = false

    this.client.emit(SocketEvent.JoinStrategy, { strategyId }, (response) => {
      if (!response.ok) {
        this.pendingCommit = null
        this.pendingBotCommit = null
        this.resolvePendingCallouts(null)
        this.resolvePendingBotCallouts(null)
        return
      }

      this.joined = true

      const pending = this.pendingCommit

      this.pendingCommit = null

      if (pending) {
        this.emitCommit(pending)
      }

      const pendingBot = this.pendingBotCommit

      this.pendingBotCommit = null

      if (pendingBot) {
        this.emitBotCommit(pendingBot)
      }

      const pendingCallouts = this.pendingCallouts.splice(0)

      for (const request of pendingCallouts) {
        void this.sendCalloutRequest(request.message).then(request.resolve)
      }

      const pendingBotCallouts = this.pendingBotCallouts.splice(0)

      for (const request of pendingBotCallouts) {
        void this.sendBotCalloutRequest(request.message).then(request.resolve)
      }
    })
  }

  leaveStrategy(strategyId: string): void {
    this.client.emit(SocketEvent.LeaveStrategy, { strategyId })
  }

  movePlayer(message: MovePlayerMessage): void {
    if (!this.joined) {
      return
    }

    this.client.emit(SocketEvent.PlayerMove, toSocketPlayerMessage(message))
  }

  commitPlayerMove(message: MovePlayerMessage): void {
    if (!this.joined) {
      this.pendingCommit = message
      return
    }

    this.emitCommit(message)
  }

  requestPlayerCallout(message: MovePlayerMessage): Promise<PlayerCallout | null> {
    if (!this.joined) {
      return new Promise((resolve) => {
        this.pendingCallouts.push({ message, resolve })
      })
    }

    return this.sendCalloutRequest(message)
  }

  moveBot(message: MoveBotMessage): void {
    if (!this.joined) {
      return
    }

    this.client.emit(SocketEvent.BotMove, toSocketBotMessage(message))
  }

  commitBotMove(message: MoveBotMessage): void {
    if (!this.joined) {
      this.pendingBotCommit = message
      return
    }

    this.emitBotCommit(message)
  }

  requestBotCallout(message: MoveBotMessage): Promise<BotCallout | null> {
    if (!this.joined) {
      return new Promise((resolve) => {
        this.pendingBotCallouts.push({ message, resolve })
      })
    }

    return this.sendBotCalloutRequest(message)
  }

  private emitCommit(message: MovePlayerMessage): void {
    this.client.emit(SocketEvent.PlayerMoveEnd, toSocketPlayerMessage(message))
  }

  private emitBotCommit(message: MoveBotMessage): void {
    this.client.emit(SocketEvent.BotMoveEnd, toSocketBotMessage(message))
  }

  private sendCalloutRequest(message: MovePlayerMessage): Promise<PlayerCallout | null> {
    return new Promise((resolve) => {
      let timer: ReturnType<typeof setTimeout> | undefined
      let settled = false

      const finish = (value: PlayerCallout | null): void => {
        if (settled) {
          return
        }

        settled = true

        if (timer) {
          clearTimeout(timer)
        }

        resolve(value)
      }

      timer = setTimeout(() => finish(null), 2000)

      this.client.emit(
        SocketEvent.PlayerCalloutRequest,
        toSocketPlayerMessage(message),
        (response) => {
          finish({
            strategyId: message.strategyId,
            stepId: message.stepId,
            playerId: message.playerId,
            callout: response.callout,
            calloutMatchType: response.calloutMatchType,
          })
        },
      )
    })
  }

  private sendBotCalloutRequest(message: MoveBotMessage): Promise<BotCallout | null> {
    return new Promise((resolve) => {
      let timer: ReturnType<typeof setTimeout> | undefined
      let settled = false

      const finish = (value: BotCallout | null): void => {
        if (settled) {
          return
        }

        settled = true

        if (timer) {
          clearTimeout(timer)
        }

        resolve(value)
      }

      timer = setTimeout(() => finish(null), 2000)

      this.client.emit(SocketEvent.BotCalloutRequest, toSocketBotMessage(message), (response) => {
        finish({
          strategyId: message.strategyId,
          stepId: message.stepId,
          botId: message.botId,
          callout: response.callout,
          calloutMatchType: response.calloutMatchType,
        })
      })
    })
  }

  private resolvePendingCallouts(value: PlayerCallout | null): void {
    for (const request of this.pendingCallouts.splice(0)) {
      request.resolve(value)
    }
  }

  private resolvePendingBotCallouts(value: BotCallout | null): void {
    for (const request of this.pendingBotCallouts.splice(0)) {
      request.resolve(value)
    }
  }

  onPlayerPositionUpdated(listener: (message: PlayerPositionUpdatedMessage) => void): () => void {
    return this.client.on(
      SocketEvent.PlayerPositionUpdated,
      (payload: SocketPlayerPositionUpdated) => {
        listener({
          strategyId: payload.strategyId,
          stepId: payload.stepId,
          playerId: payload.playerId,
          position: new Position(payload.position.x, payload.position.y),
          callout: payload.callout,
          calloutMatchType: payload.calloutMatchType,
          confirmed: payload.confirmed,
        })
      },
    )
  }

  onPlayerMoveRejected(listener: (message: PlayerMoveRejectedMessage) => void): () => void {
    return this.client.on(SocketEvent.PlayerMoveRejected, (payload: SocketPlayerMoveRejected) => {
      listener({
        strategyId: payload.strategyId,
        stepId: payload.stepId,
        playerId: payload.playerId,
        position: payload.position ? new Position(payload.position.x, payload.position.y) : null,
        reason: payload.reason,
      })
    })
  }

  onBotPositionUpdated(listener: (message: BotPositionUpdatedMessage) => void): () => void {
    return this.client.on(SocketEvent.BotPositionUpdated, (payload: SocketBotPositionUpdated) => {
      listener({
        strategyId: payload.strategyId,
        stepId: payload.stepId,
        botId: payload.botId,
        position: new Position(payload.position.x, payload.position.y),
        callout: payload.callout,
        calloutMatchType: payload.calloutMatchType,
        confirmed: payload.confirmed,
      })
    })
  }

  onBotMoveRejected(listener: (message: BotMoveRejectedMessage) => void): () => void {
    return this.client.on(SocketEvent.BotMoveRejected, (payload: SocketBotMoveRejected) => {
      listener({
        strategyId: payload.strategyId,
        stepId: payload.stepId,
        botId: payload.botId,
        position: payload.position ? new Position(payload.position.x, payload.position.y) : null,
        reason: payload.reason,
      })
    })
  }

  onStrategyUpdated(listener: (strategyId: string) => void): () => void {
    return this.client.on(SocketEvent.StrategyUpdated, (payload: SocketStrategyUpdated) => {
      listener(payload.strategyId)
    })
  }
}
