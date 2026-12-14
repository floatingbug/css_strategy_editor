import type { StrategyPosition } from '../types.js';
import validatePosition from '../services/validatePosition.js';
import type { BotMovePayload } from './messages.js';

function isNonEmptyString(value: unknown): value is string {
    return typeof value === 'string' && value.length > 0;
}

function isPosition(value: unknown): value is StrategyPosition {
    return (
        typeof value === 'object'
        && value !== null
        && 'x' in value
        && 'y' in value
    );
}

export function isBotMovePayload(payload: unknown): payload is BotMovePayload {
    if (typeof payload !== 'object' || payload === null) {
        return false;
    }

    const candidate = payload as Partial<BotMovePayload>;

    return (
        isNonEmptyString(candidate.strategyId)
        && isNonEmptyString(candidate.stepId)
        && isNonEmptyString(candidate.botId)
        && isPosition(candidate.position)
    );
}

/**
 * Gibt `null` zurück, wenn die Nachricht gültig ist, sonst den Grund.
 */
export function validateBotMovePayload(payload: unknown): string | null {
    if (!isBotMovePayload(payload)) {
        return 'Invalid bot move payload';
    }

    try {
        validatePosition(payload.position);
    }
    catch (error) {
        return error instanceof Error ? error.message : 'Invalid position';
    }

    return null;
}
