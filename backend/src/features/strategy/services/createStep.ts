import { randomUUID } from 'node:crypto';

import { AppError } from '../../../types/errors.js';
import model from '../models/index.js';
import type { StrategyPlayerState, StrategyResponse, StrategyStep } from '../types.js';
import applyPlayerActions from './applyPlayerActions.js';
import assertStrategyAccess from './assertStrategyAccess.js';
import { cloneBotState, clonePosition } from './cloneStepData.js';
import { createBotState, createPlayerState } from './createSetupStep.js';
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

        const ordered = [...strategy.steps].sort((first, second) => first.order - second.order);
        const previous = ordered.at(-1);

        if (!previous) {
            throw new AppError(400, 'Die Strategie enthält keinen Schritt');
        }

        const playerStates: StrategyPlayerState[] = previous.playerStates?.length
            ? applyPlayerActions({
                playerStates: previous.playerStates,
                actions: previous.actions ?? [],
            }).playerStates
            : strategy.team.players.map((player) => createPlayerState(player.id));

        const botStates = strategy.bots.map((bot) => {
            const previousState = (previous.botStates ?? []).find((state) => state.botId === bot.id);

            return previousState ? cloneBotState(previousState) : createBotState(bot.id);
        });

        const step: StrategyStep = {
            id: stepId,
            name: 'New Step',
            order: previous.order + 1,
            playerPositions: (previous.playerPositions ?? []).map((entry) => ({
                playerId: entry.playerId,
                position: entry.position ? clonePosition(entry.position) : null,
            })),
            botPositions: strategy.bots.map((bot) => {
                const previousEntry = (previous.botPositions ?? []).find(
                    (entry) => entry.botId === bot.id
                );

                return {
                    botId: bot.id,
                    position: previousEntry?.position ? clonePosition(previousEntry.position) : null,
                };
            }),
            playerStates,
            botStates,
            utilities: [],
            actions: [],
        };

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
