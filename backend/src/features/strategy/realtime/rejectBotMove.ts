import type { AppSocket } from '../../../types/socket.js';
import type { StrategyPosition } from '../types.js';
import { SocketEvent } from './messages.js';
import type { BotMovePayload } from './messages.js';

interface RejectedPayload {
    strategyId?: unknown;
    stepId?: unknown;
    botId?: unknown;
}

function stringOrEmpty(value: unknown): string {
    return typeof value === 'string' ? value : '';
}

export default function rejectBotMove(
    socket: AppSocket,
    payload: BotMovePayload | RejectedPayload | unknown,
    reason: string,
    position: StrategyPosition | null = null
): void {
    const candidate = (typeof payload === 'object' && payload !== null
        ? payload
        : {}) as RejectedPayload;

    socket.emit(SocketEvent.BotMoveRejected, {
        strategyId: stringOrEmpty(candidate.strategyId),
        stepId: stringOrEmpty(candidate.stepId),
        botId: stringOrEmpty(candidate.botId),
        position,
        reason,
    });
}
