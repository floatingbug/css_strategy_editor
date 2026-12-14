import { AppError } from '../../../types/errors.js';
import model from '../models/index.js';
import type { StrategyResponse } from '../types.js';
import assertStrategyAccess from './assertStrategyAccess.js';
import toStrategyResponse from './toStrategyResponse.js';

/**
 * Entfernt einen Bot samt seiner Positions- und Zustandseinträge aus allen
 * Schritten. Ein gelöschter Bot darf in keinem Schritt mehr referenziert werden.
 */
export default async ({
    strategyId,
    userId,
    botId,
}: {
    strategyId: string;
    userId: string;
    botId: string;
}): Promise<StrategyResponse> => {
    let lastConflict: AppError | null = null;

    for (let attempt = 0; attempt < 2; attempt += 1) {
        const strategy = await model.findStrategyById({ strategyId });

        if (!strategy) {
            throw new AppError(404, 'Strategy not found');
        }

        await assertStrategyAccess({ strategy, userId });

        const bots = strategy.bots ?? [];

        if (!bots.some((entry) => entry.id === botId)) {
            throw new AppError(404, 'Bot not found');
        }

        const steps = strategy.steps.map((step) => ({
            ...step,
            botPositions: (step.botPositions ?? []).filter((entry) => entry.botId !== botId),
            botStates: (step.botStates ?? []).filter((entry) => entry.botId !== botId),
        }));

        const document = await model.replaceStrategy({
            strategyId,
            version: strategy.version,
            changes: {
                name: strategy.name,
                mapId: strategy.mapId,
                team: strategy.team,
                bots: bots.filter((entry) => entry.id !== botId),
                steps,
                updatedAt: new Date(),
            },
        });

        if (document) {
            return toStrategyResponse(document);
        }

        lastConflict = new AppError(409, 'Strategy version conflict');
    }

    throw lastConflict ?? new AppError(409, 'Strategy version conflict');
};
