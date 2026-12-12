import type { MovePlayerMessage } from '../../application/models/MovePlayerMessage'
import type { PlayerMoveRejectedMessage } from '../../application/models/PlayerMoveRejectedMessage'
import type { PlayerPositionUpdatedMessage } from '../../application/models/PlayerPositionUpdatedMessage'
import type { StrategyRealtimePort } from '../../application/ports/StrategyRealtimePort'
import { Position } from '../../domain/valueObjects/Position'
import type { SocketClient } from '../socketio/SocketClient'
import { SocketEvent } from '../socketio/SocketEvent'
import type {
  SocketPlayerMove,
  SocketPlayerMoveRejected,
  SocketPlayerPositionUpdated,
  SocketPosition,
} from '../socketio/SocketEvent'

function toSocketPosition(position: Position): SocketPosition {
  return { x: position.x, y: position.y }
}

function toSocketMessage(message: MovePlayerMessage): SocketPlayerMove {
  return {
    strategyId: message.strategyId,
    stepId: message.stepId,
    playerId: message.playerId,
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
        return
      }

      this.joined = true

      const pending = this.pendingCommit

      this.pendingCommit = null

      if (pending) {
        this.emitCommit(pending)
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

    this.client.emit(SocketEvent.PlayerMove, toSocketMessage(message))
  }

  commitPlayerMove(message: MovePlayerMessage): void {
    if (!this.joined) {
      this.pendingCommit = message
      return
    }

    this.emitCommit(message)
  }

  private emitCommit(message: MovePlayerMessage): void {
    this.client.emit(SocketEvent.PlayerMoveEnd, toSocketMessage(message))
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
}
