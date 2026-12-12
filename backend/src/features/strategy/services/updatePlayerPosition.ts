import { AppError } from '../../../types/errors.js';
import model from '../models/index.js';
import type { StrategyPosition, StrategyResponse } from '../types.js';
import assertStrategyAccess from './assertStrategyAccess.js';
import toStrategyResponse from './toStrategyResponse.js';
import validatePosition from './validatePosition.js';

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
    const strategy = await model.findStrategyById({ strategyId });

    if (!strategy) {
        throw new AppError(404, 'Strategy not found');
    }

    await assertStrategyAccess({ strategy, userId });

    if (strategy.version !== version) {
        throw new AppError(409, 'Strategy version conflict');
    }

    const step = strategy.steps.find((entry) => entry.id === stepId);

    if (!step) {
        throw new AppError(404, 'Step not found');
    }

    const playerPosition = step.playerPositions.find((entry) => entry.playerId === playerId);

    if (!playerPosition) {
        throw new AppError(404, 'Player position not found');
    }

    validatePosition(position);
    playerPosition.position = position;

    const document = await model.replaceStrategy({
        strategyId,
        version,
        changes: {
            name: strategy.name,
            mapId: strategy.mapId,
            team: strategy.team,
            bots: strategy.bots,
            steps: strategy.steps,
            updatedAt: new Date(),
        },
    });

    if (!document) {
        throw new AppError(409, 'Strategy version conflict');
    }

    return toStrategyResponse(document);
};
