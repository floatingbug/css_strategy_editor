import type { StrategyPosition, StrategyResponse } from '../types.js';
import applyPlayerPosition from './applyPlayerPosition.js';

export default async ({
    strategyId,
    userId,
    stepId,
    playerId,
    position,
    version,
}: {
    strategyId: string;
    userId: string;
    stepId: string;
    playerId: string;
    position: StrategyPosition;
    version: number;
}): Promise<StrategyResponse> => {
    return applyPlayerPosition({
        strategyId,
        userId,
        stepId,
        playerId,
        position,
        expectedVersion: version,
    });
};
