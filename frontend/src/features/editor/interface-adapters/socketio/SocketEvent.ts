import type { Socket } from 'socket.io-client'

export const SocketEvent = {
  JoinStrategy: 'strategy:join',
  LeaveStrategy: 'strategy:leave',
  PlayerMove: 'player:move',
  PlayerMoveEnd: 'player:move:end',
  PlayerPositionUpdated: 'player:position-updated',
  PlayerMoveRejected: 'player:move:rejected',
} as const

export interface SocketPosition {
  readonly x: number
  readonly y: number
}

export interface SocketJoinStrategy {
  readonly strategyId: string
}

export interface SocketJoinResponse {
  readonly ok: boolean
  readonly error?: string
}

export interface SocketPlayerMove {
  readonly strategyId: string
  readonly stepId: string
  readonly playerId: string
  readonly position: SocketPosition
}

export interface SocketPlayerPositionUpdated extends SocketPlayerMove {
  readonly callout: string | null
  readonly confirmed: boolean
}

export interface SocketPlayerMoveRejected {
  readonly strategyId: string
  readonly stepId: string
  readonly playerId: string
  readonly position: SocketPosition | null
  readonly reason: string
}

export interface SocketClientToServerEvents {
  [SocketEvent.JoinStrategy]: (
    payload: SocketJoinStrategy,
    ack?: (response: SocketJoinResponse) => void,
  ) => void
  [SocketEvent.LeaveStrategy]: (payload: SocketJoinStrategy) => void
  [SocketEvent.PlayerMove]: (payload: SocketPlayerMove) => void
  [SocketEvent.PlayerMoveEnd]: (payload: SocketPlayerMove) => void
}

export interface SocketServerToClientEvents {
  [SocketEvent.PlayerPositionUpdated]: (payload: SocketPlayerPositionUpdated) => void
  [SocketEvent.PlayerMoveRejected]: (payload: SocketPlayerMoveRejected) => void
}

export type AppSocket = Socket<SocketServerToClientEvents, SocketClientToServerEvents>
