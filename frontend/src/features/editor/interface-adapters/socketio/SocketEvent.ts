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
  BotMove: 'bot:move',
  BotMoveEnd: 'bot:move:end',
  BotCalloutRequest: 'bot:callout-request',
  BotPositionUpdated: 'bot:position-updated',
  BotMoveRejected: 'bot:move:rejected',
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

export interface SocketBotMove {
  readonly strategyId: string
  readonly stepId: string
  readonly botId: string
  readonly position: SocketPosition
}

export interface SocketBotPositionUpdated extends SocketBotMove {
  readonly callout: string | null
  readonly calloutMatchType: CalloutMatchType | null
  readonly confirmed: boolean
}

export interface SocketBotCalloutResponse {
  readonly callout: string | null
  readonly calloutMatchType: CalloutMatchType | null
}

export interface SocketBotMoveRejected {
  readonly strategyId: string
  readonly stepId: string
  readonly botId: string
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
  [SocketEvent.BotMove]: (payload: SocketBotMove) => void
  [SocketEvent.BotMoveEnd]: (payload: SocketBotMove) => void
  [SocketEvent.BotCalloutRequest]: (
    payload: SocketBotMove,
    ack: (response: SocketBotCalloutResponse) => void,
  ) => void
}

export interface SocketServerToClientEvents {
  [SocketEvent.StrategyUpdated]: (payload: SocketStrategyUpdated) => void
  [SocketEvent.PlayerPositionUpdated]: (payload: SocketPlayerPositionUpdated) => void
  [SocketEvent.PlayerMoveRejected]: (payload: SocketPlayerMoveRejected) => void
  [SocketEvent.BotPositionUpdated]: (payload: SocketBotPositionUpdated) => void
  [SocketEvent.BotMoveRejected]: (payload: SocketBotMoveRejected) => void
}

export type AppSocket = Socket<SocketServerToClientEvents, SocketClientToServerEvents>
