import type { CalloutMatchType } from '../../map/services/findCallout.js';
import type { StrategyPosition } from '../types.js';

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
} as const;

export interface StrategyRoomPayload {
    strategyId: string;
}

export interface StrategyUpdatedPayload {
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
    calloutMatchType: CalloutMatchType | null;
    confirmed: boolean;
}

export interface PlayerCalloutResponse {
    callout: string | null;
    calloutMatchType: CalloutMatchType | null;
}

export interface PlayerMoveRejectedPayload {
    strategyId: string;
    stepId: string;
    playerId: string;
    position: StrategyPosition | null;
    reason: string;
}

export interface BotMovePayload {
    strategyId: string;
    stepId: string;
    botId: string;
    position: StrategyPosition;
}

export interface BotPositionUpdatedPayload extends BotMovePayload {
    callout: string | null;
    calloutMatchType: CalloutMatchType | null;
    confirmed: boolean;
}

export interface BotCalloutResponse {
    callout: string | null;
    calloutMatchType: CalloutMatchType | null;
}

export interface BotMoveRejectedPayload {
    strategyId: string;
    stepId: string;
    botId: string;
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
    [SocketEvent.PlayerCalloutRequest]: (
        payload: PlayerMovePayload,
        ack?: (response: PlayerCalloutResponse) => void
    ) => void;
    [SocketEvent.BotMove]: (payload: BotMovePayload) => void;
    [SocketEvent.BotMoveEnd]: (payload: BotMovePayload) => void;
    [SocketEvent.BotCalloutRequest]: (
        payload: BotMovePayload,
        ack?: (response: BotCalloutResponse) => void
    ) => void;
}

export interface ServerToClientEvents {
    [SocketEvent.StrategyUpdated]: (payload: StrategyUpdatedPayload) => void;
    [SocketEvent.PlayerPositionUpdated]: (payload: PlayerPositionUpdatedPayload) => void;
    [SocketEvent.PlayerMoveRejected]: (payload: PlayerMoveRejectedPayload) => void;
    [SocketEvent.BotPositionUpdated]: (payload: BotPositionUpdatedPayload) => void;
    [SocketEvent.BotMoveRejected]: (payload: BotMoveRejectedPayload) => void;
}

export interface InterServerEvents {}

export interface SocketData {
    userId: string;
    strategyId?: string;
    mapId?: string;
}

export function strategyRoom(strategyId: string): string {
    return `strategy:${strategyId}`;
}
