import type { StrategyPosition } from '../types.js';

export const SocketEvent = {
    JoinStrategy: 'strategy:join',
    LeaveStrategy: 'strategy:leave',
    PlayerMove: 'player:move',
    PlayerMoveEnd: 'player:move:end',
    PlayerPositionUpdated: 'player:position-updated',
    PlayerMoveRejected: 'player:move:rejected',
} as const;

export interface StrategyRoomPayload {
    strategyId: string;
}

export interface PlayerMovePayload {
    strategyId: string;
    stepId: string;
    playerId: string;
    position: StrategyPosition;
}

export interface PlayerPositionUpdatedPayload extends PlayerMovePayload {
    callout: string | null;
    confirmed: boolean;
}

export interface PlayerMoveRejectedPayload {
    strategyId: string;
    stepId: string;
    playerId: string;
    position: StrategyPosition | null;
    reason: string;
}

export interface JoinStrategyResponse {
    ok: boolean;
    error?: string;
}

export interface ClientToServerEvents {
    [SocketEvent.JoinStrategy]: (
        payload: StrategyRoomPayload,
        ack?: (response: JoinStrategyResponse) => void
    ) => void;
    [SocketEvent.LeaveStrategy]: (payload: StrategyRoomPayload) => void;
    [SocketEvent.PlayerMove]: (payload: PlayerMovePayload) => void;
    [SocketEvent.PlayerMoveEnd]: (payload: PlayerMovePayload) => void;
}

export interface ServerToClientEvents {
    [SocketEvent.PlayerPositionUpdated]: (payload: PlayerPositionUpdatedPayload) => void;
    [SocketEvent.PlayerMoveRejected]: (payload: PlayerMoveRejectedPayload) => void;
}

export interface InterServerEvents {}

export interface SocketData {
    userId: string;
}

export function strategyRoom(strategyId: string): string {
    return `strategy:${strategyId}`;
}
