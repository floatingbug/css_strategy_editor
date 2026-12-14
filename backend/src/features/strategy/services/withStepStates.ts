import type { StrategyBot, StrategyStep, StrategyTeam } from '../types.js';
import { createBotState, createPlayerState } from './createSetupStep.js';

/**
 * Ergänzt fehlende Zustands- und Positionseinträge eines Schritts. Das hält
 * ältere Clients und bestehende Dokumente lauffähig, ohne dass Zustände doppelt
 * gepflegt werden.
 */
export default function withStepStates(
    steps: readonly StrategyStep[],
    team: StrategyTeam,
    bots: readonly StrategyBot[]
): StrategyStep[] {
    return steps.map((step) => {
        const existingPositions = step.botPositions ?? [];
        const missingPositions = bots
            .filter((bot) => !existingPositions.some((entry) => entry.botId === bot.id))
            .map((bot) => ({ botId: bot.id, position: null }));

        return {
            ...step,
            botPositions: [...existingPositions, ...missingPositions],
            playerStates: step.playerStates?.length
                ? step.playerStates
                : team.players.map((player) => createPlayerState(player.id)),
            botStates: step.botStates?.length
                ? step.botStates
                : bots.map((bot) => createBotState(bot.id)),
            utilities: step.utilities ?? [],
            actions: step.actions ?? [],
        };
    });
}
