import type { Socket } from 'socket.io-client'

import type { CalloutMatchType } from '../../application/models/CalloutMatchType'

export const SocketEvent = {
  JoinStrategy: 'strategy:join',
  LeaveStrategy: 'strategy:leave',
  StrategyUpdated: 'strategy:updated',
  PlayerMove: 'player:move',
  PlayerMoveEnd: 'player:move:end',
  PlayerCalloutRequest: 'player:callout-request',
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

export interface SocketStrategyUpdated {
  readonly strategyId: string
}

export interface SocketPlayerMove {
  readonly strategyId: string
  readonly stepId: string
  readonly playerId: string
  readonly position: SocketPosition
}

export interface SocketPlayerPositionUpdated extends SocketPlayerMove {
  readonly callout: string | null
  readonly calloutMatchType: CalloutMatchType | null
  readonly confirmed: boolean
}

export interface SocketPlayerCalloutResponse {
  readonly callout: string | null
  readonly calloutMatchType: CalloutMatchType | null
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
  [SocketEvent.PlayerCalloutRequest]: (
    payload: SocketPlayerMove,
    ack: (response: SocketPlayerCalloutResponse) => void,
  ) => void
}

export interface SocketServerToClientEvents {
  [SocketEvent.StrategyUpdated]: (payload: SocketStrategyUpdated) => void
  [SocketEvent.PlayerPositionUpdated]: (payload: SocketPlayerPositionUpdated) => void
  [SocketEvent.PlayerMoveRejected]: (payload: SocketPlayerMoveRejected) => void
}

export type AppSocket = Socket<SocketServerToClientEvents, SocketClientToServerEvents>
