import type { StrategyPosition } from '../types.js';
import applyPlayerPosition from './applyPlayerPosition.js';

/**
 * Persistiert die finale Position aus einer Echtzeit-Nachricht. Die erwartete
 * Version stammt bewusst vom Server und nicht vom Client.
 */
export default async ({
    strategyId,
    userId,
    stepId,
    playerId,
    position,
}: {
    strategyId: string;
    userId: string;
    stepId: string;
    playerId: string;
    position: StrategyPosition;
}): Promise<StrategyPosition> => {
    const strategy = await applyPlayerPosition({
        strategyId,
        userId,
        stepId,
        playerId,
        position,
    });

    const step = strategy.steps.find((entry) => entry.id === stepId);
    const playerPosition = step?.playerPositions.find((entry) => entry.playerId === playerId);

    return playerPosition?.position ?? position;
};
