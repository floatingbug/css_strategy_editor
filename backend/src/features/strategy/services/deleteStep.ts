import { AppError } from '../../../types/errors.js';
import model from '../models/index.js';
import type { StrategyResponse } from '../types.js';
import assertStrategyAccess from './assertStrategyAccess.js';
import { recomputeFollowingStepsFromIndex } from './recomputeFollowingSteps.js';
import toStrategyResponse from './toStrategyResponse.js';

/**
 * Entfernt einen Schritt und setzt die Reihenfolge der verbleibenden Schritte
 * lückenlos neu. Die Folgezustände werden ab dem Vorgänger neu berechnet.
 */
export default async ({
    strategyId,
    userId,
    stepId,
}: {
    strategyId: string;
    userId: string;
    stepId: string;
}): Promise<StrategyResponse> => {
    let lastConflict: AppError | null = null;

    for (let attempt = 0; attempt < 2; attempt += 1) {
        const strategy = await model.findStrategyById({ strategyId });

        if (!strategy) {
            throw new AppError(404, 'Strategy not found');
        }

        await assertStrategyAccess({ strategy, userId });

        const ordered = [...strategy.steps].sort((first, second) => first.order - second.order);
        const index = ordered.findIndex((step) => step.id === stepId);

        if (index === -1) {
            throw new AppError(404, 'Step not found');
        }

        if (ordered.length === 1) {
            throw new AppError(400, 'Die Strategie benötigt mindestens einen Schritt');
        }

        ordered.splice(index, 1);
        ordered.forEach((step, position) => {
            step.order = position;
        });
        recomputeFollowingStepsFromIndex(ordered, Math.max(index - 1, -1));

        const document = await model.replaceStrategy({
            strategyId,
            version: strategy.version,
            changes: {
                name: strategy.name,
                mapId: strategy.mapId,
                team: strategy.team,
                bots: strategy.bots,
                steps: ordered,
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
