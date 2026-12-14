import type { StrategyPosition, StrategyResponse } from '../types.js';
import applyBotPosition from './applyBotPosition.js';

/**
 * Speichert eine Bot-Position über die HTTP-API. Der Client übermittelt die
 * erwartete Strategie-Version, damit konkurrierende Änderungen als Konflikt
 * erkannt werden.
 */
export default async ({
    strategyId,
    userId,
    stepId,
    botId,
    position,
    version,
}: {
    strategyId: string;
    userId: string;
    stepId: string;
    botId: string;
    position: StrategyPosition;
    version: number;
}): Promise<StrategyResponse> => {
    return applyBotPosition({
        strategyId,
        userId,
        stepId,
        botId,
        position,
        expectedVersion: version,
    });
};
