import { AppError } from '../../../types/errors.js';
import model from '../models/index.js';
import type { StrategyResponse, StrategyStepUpdateInput } from '../types.js';
import assertStrategyAccess from './assertStrategyAccess.js';
import toStrategyResponse from './toStrategyResponse.js';
import validateUtilities from './validateUtilities.js';

function validateStepInput(input: StrategyStepUpdateInput): { name: string; order: number } {
    const name = input.name.trim();

    if (!name) {
        throw new AppError(400, 'Step-Name darf nicht leer sein');
    }

    if (!Number.isInteger(input.order) || input.order < 0) {
        throw new AppError(400, 'Step-order ist ungültig');
    }

    return { name, order: input.order };
}

/**
 * Aktualisiert Name und Reihenfolge eines Schritts. Es wird immer der frische
 * Strategie-Stand geladen; bei einem Schreibkonflikt wird einmal erneut
 * versucht, damit parallele Positionsänderungen den Save nicht blockieren.
 */
export default async ({
    strategyId,
    userId,
    stepId,
    input,
}: {
    strategyId: string;
    userId: string;
    stepId: string;
    input: StrategyStepUpdateInput;
}): Promise<StrategyResponse> => {
    const { name, order } = validateStepInput(input);

    let lastConflict: AppError | null = null;

    for (let attempt = 0; attempt < 2; attempt += 1) {
        const strategy = await model.findStrategyById({ strategyId });

        if (!strategy) {
            throw new AppError(404, 'Strategy not found');
        }

        await assertStrategyAccess({ strategy, userId });

        const step = strategy.steps.find((entry) => entry.id === stepId);

        if (!step) {
            throw new AppError(404, 'Step not found');
        }

        if (strategy.steps.some((entry) => entry.id !== stepId && entry.order === order)) {
            throw new AppError(400, 'Step-Reihenfolge muss eindeutig sein');
        }

        if (input.utilities !== undefined) {
            const playerIds = new Set(strategy.team.players.map((player) => player.id));

            validateUtilities(input.utilities, playerIds, stepId);
            step.utilities = input.utilities;
        }

        step.name = name;
        step.order = order;

        const document = await model.replaceStrategy({
            strategyId,
            version: strategy.version,
            changes: {
                name: strategy.name,
                mapId: strategy.mapId,
                team: strategy.team,
                bots: strategy.bots,
                steps: strategy.steps,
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
