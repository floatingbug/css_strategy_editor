import { randomUUID } from 'node:crypto';

import { AppError } from '../../../types/errors.js';
import model from '../models/index.js';
import type { StrategyResponse } from '../types.js';
import assertStrategyAccess from './assertStrategyAccess.js';
import buildFollowingStep from './buildFollowingStep.js';
import toStrategyResponse from './toStrategyResponse.js';

/**
 * Legt einen neuen Folgeschritt am Ende der Strategie an. Positionen werden
 * vom letzten Schritt übernommen, Zustände aus dessen Actions abgeleitet.
 */
export default async ({
    strategyId,
    userId,
}: {
    strategyId: string;
    userId: string;
}): Promise<StrategyResponse> => {
    const stepId = `step-${randomUUID()}`;
    let lastConflict: AppError | null = null;

    for (let attempt = 0; attempt < 2; attempt += 1) {
        const strategy = await model.findStrategyById({ strategyId });

        if (!strategy) {
            throw new AppError(404, 'Strategy not found');
        }

        await assertStrategyAccess({ strategy, userId });

        const step = buildFollowingStep(strategy, stepId);

        const document = await model.replaceStrategy({
            strategyId,
            version: strategy.version,
            changes: {
                name: strategy.name,
                mapId: strategy.mapId,
                team: strategy.team,
                bots: strategy.bots,
                steps: [...strategy.steps, step],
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
