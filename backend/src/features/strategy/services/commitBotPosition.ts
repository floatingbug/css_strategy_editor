import type { StrategyPosition } from '../types.js';
import applyBotPosition from './applyBotPosition.js';

/**
 * Persistiert die finale Bot-Position aus einer Echtzeit-Nachricht. Die
 * erwartete Version stammt bewusst vom Server und nicht vom Client.
 */
export default async ({
    strategyId,
    userId,
    stepId,
    botId,
    position,
}: {
    strategyId: string;
    userId: string;
    stepId: string;
    botId: string;
    position: StrategyPosition;
}): Promise<StrategyPosition> => {
    const strategy = await applyBotPosition({
        strategyId,
        userId,
        stepId,
        botId,
        position,
    });

    const step = strategy.steps.find((entry) => entry.id === stepId);
    const botPosition = step?.botPositions.find((entry) => entry.botId === botId);

    return botPosition?.position ?? position;
};
