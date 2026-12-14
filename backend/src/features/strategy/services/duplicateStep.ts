import { randomUUID } from 'node:crypto';

import { AppError } from '../../../types/errors.js';
import model from '../models/index.js';
import type {
    StrategyPlayerAction,
    StrategyPlayerState,
    StrategyResponse,
    StrategyStep,
    StrategyUtility,
} from '../types.js';
import assertStrategyAccess from './assertStrategyAccess.js';
import { cloneBotState, clonePosition } from './cloneStepData.js';
import { createBotState } from './createSetupStep.js';
import { recomputeFollowingStepsFromIndex } from './recomputeFollowingSteps.js';
import toStrategyResponse from './toStrategyResponse.js';

function cloneUtilities(utilities: readonly StrategyUtility[]): {
    utilities: StrategyUtility[];
    utilityIdMap: Map<string, string>;
} {
    const utilityIdMap = new Map<string, string>();

    const cloned = utilities.map((utility) => {
        const id = `utility-${randomUUID()}`;

        utilityIdMap.set(utility.id, id);

        return {
            ...utility,
            id,
            position: clonePosition(utility.position),
            ...(utility.landingPosition
                ? { landingPosition: clonePosition(utility.landingPosition) }
                : {}),
        };
    });

    return { utilities: cloned, utilityIdMap };
}

function cloneActions(
    actions: readonly StrategyPlayerAction[],
    utilityIdMap: Map<string, string>
): StrategyPlayerAction[] {
    return structuredClone(actions).map((action) => {
        if ('placedUtilityId' in action && action.placedUtilityId) {
            const placedUtilityId = utilityIdMap.get(action.placedUtilityId);

            if (placedUtilityId) {
                return { ...action, placedUtilityId };
            }
        }

        return action;
    });
}

/**
 * Kopiert einen Schritt als eigenständigen Schritt direkt hinter das Original.
 * Der neue Schritt erhält eine neue ID und eigene Utility-IDs.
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
    const duplicateId = `step-${randomUUID()}`;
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

        const source = ordered[index];

        if (!source) {
            throw new AppError(404, 'Step not found');
        }

        const { utilities, utilityIdMap } = cloneUtilities(source.utilities ?? []);

        const duplicate: StrategyStep = {
            ...source,
            id: duplicateId,
            name: `${source.name} Copy`,
            playerPositions: (source.playerPositions ?? []).map((entry) => ({
                playerId: entry.playerId,
                position: entry.position ? clonePosition(entry.position) : null,
            })),
            botPositions: strategy.bots.map((bot) => {
                const sourceEntry = (source.botPositions ?? []).find(
                    (entry) => entry.botId === bot.id
                );

                return {
                    botId: bot.id,
                    position: sourceEntry?.position ? clonePosition(sourceEntry.position) : null,
                };
            }),
            playerStates: structuredClone(source.playerStates ?? []) as StrategyPlayerState[],
            botStates: strategy.bots.map((bot) => {
                const sourceState = (source.botStates ?? []).find((state) => state.botId === bot.id);

                return sourceState ? cloneBotState(sourceState) : createBotState(bot.id);
            }),
            utilities,
            actions: cloneActions(source.actions ?? [], utilityIdMap),
        };

        ordered.splice(index + 1, 0, duplicate);
        ordered.forEach((step, position) => {
            step.order = position;
        });
        recomputeFollowingStepsFromIndex(ordered, index + 1);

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
