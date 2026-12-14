import { AppError } from '../../../types/errors.js';
import type { StrategyDocument, StrategyPlayerState, StrategyStep } from '../types.js';
import applyPlayerActions from './applyPlayerActions.js';
import { cloneBotState, clonePosition } from './cloneStepData.js';
import { createBotState, createPlayerState } from './createSetupStep.js';

/**
 * Baut einen neuen Folgeschritt am Ende der Strategie. Positionen werden vom
 * letzten Schritt übernommen, Zustände aus dessen Actions abgeleitet.
 */
export default function buildFollowingStep(
    strategy: StrategyDocument,
    stepId: string
): StrategyStep {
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

    return {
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
}
