import type { AppSocket } from '../../../types/socket.js';
import type { StrategyPosition } from '../types.js';
import { SocketEvent } from './messages.js';
import type { PlayerMovePayload } from './messages.js';

interface RejectedPayload {
    strategyId?: unknown;
    stepId?: unknown;
    playerId?: unknown;
}

function stringOrEmpty(value: unknown): string {
    return typeof value === 'string' ? value : '';
}

export default function rejectPlayerMove(
    socket: AppSocket,
    payload: PlayerMovePayload | RejectedPayload | unknown,
    reason: string,
    position: StrategyPosition | null = null
): void {
    const candidate = (typeof payload === 'object' && payload !== null
        ? payload
        : {}) as RejectedPayload;

    socket.emit(SocketEvent.PlayerMoveRejected, {
        strategyId: stringOrEmpty(candidate.strategyId),
        stepId: stringOrEmpty(candidate.stepId),
        playerId: stringOrEmpty(candidate.playerId),
        position,
        reason,
    });
}
