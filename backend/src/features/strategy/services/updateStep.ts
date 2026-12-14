import { AppError } from '../../../types/errors.js';
import { MAX_MONEY } from '../../../utils/equipmentRules.js';
import model from '../models/index.js';
import type {
    StrategyResponse,
    StrategyStepUpdateInput,
} from '../types.js';
import applyPlayerActions from './applyPlayerActions.js';
import assertStrategyAccess from './assertStrategyAccess.js';
import { createPlayerState } from './createSetupStep.js';
import recomputeFollowingSteps from './recomputeFollowingSteps.js';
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

function validateStartingMoney(value: number): number {
    if (!Number.isInteger(value) || value < 0 || value > MAX_MONEY) {
        throw new AppError(400, 'Startgeld ist ungültig');
    }

    return value;
}

/**
 * Aktualisiert Name, Reihenfolge, Map-Utilities und Actions eines Schritts.
 * Es wird immer der frische Strategie-Stand geladen; bei einem Schreibkonflikt
 * wird einmal erneut versucht, damit parallele Positionsänderungen den Save
 * nicht blockieren.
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

        const orderChanged = step.order !== order;
        const actionsChanged = input.actions !== undefined;
        const startingMoney = input.startingMoney;
        const startingMoneyChanged = startingMoney !== undefined;

        if (input.utilities !== undefined) {
            const playerIds = new Set(strategy.team.players.map((player) => player.id));

            validateUtilities(input.utilities, playerIds, stepId);
            step.utilities = input.utilities;
        }

        if (startingMoneyChanged) {
            const firstStep = [...strategy.steps].sort(
                (first, second) => first.order - second.order
            )[0];

            if (firstStep?.id !== step.id) {
                throw new AppError(400, 'Startgeld ist nur im ersten Schritt möglich');
            }

            const money = validateStartingMoney(startingMoney);
            const states = step.playerStates?.length
                ? step.playerStates
                : strategy.team.players.map((player) => createPlayerState(player.id));

            step.playerStates = states.map((state) => ({ ...state, money }));
        }

        if (input.actions !== undefined) {
            applyPlayerActions({
                playerStates: step.playerStates ?? [],
                actions: input.actions,
            });
            step.actions = input.actions;
        }

        step.name = name;
        step.order = order;

        if (orderChanged || actionsChanged || startingMoneyChanged) {
            // Die chronologische Reihenfolge und die Startwerte bestimmen alle
            // Folgezustände.
            recomputeFollowingSteps(strategy.steps, stepId);
        }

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
