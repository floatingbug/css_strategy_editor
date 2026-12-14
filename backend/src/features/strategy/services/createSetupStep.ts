import type { StrategyBot, StrategyBotState, StrategyPlayerState, StrategyStep, StrategyTeam } from '../types.js';
import { MAX_HEALTH, STARTING_MONEY } from '../../../utils/equipmentRules.js';

export function createPlayerState(playerId: string): StrategyPlayerState {
    return {
        playerId,
        health: MAX_HEALTH,
        armor: 0,
        money: STARTING_MONEY,
        helmet: false,
        defuseKit: false,
        weapons: [],
        utilities: [],
        activeWeaponId: null,
    };
}

export function createBotState(botId: string): StrategyBotState {
    return {
        botId,
        health: MAX_HEALTH,
        armor: 0,
        money: STARTING_MONEY,
        helmet: false,
        defuseKit: false,
        weapons: [],
        utilities: [],
        activeWeaponId: null,
    };
}

/**
 * Erzeugt den leeren Startschritt einer neuen Strategie. Alle Team-Spieler und
 * Bots sind enthalten, ihre Position wird erst im Editor gesetzt.
 */
export default function createSetupStep(team: StrategyTeam, bots: readonly StrategyBot[] = []): StrategyStep {
    return {
        id: 'step-1',
        name: 'Setup',
        order: 0,
        playerPositions: team.players.map((player) => ({
            playerId: player.id,
            position: null,
        })),
        botPositions: bots.map((bot) => ({
            botId: bot.id,
            position: null,
        })),
        playerStates: team.players.map((player) => createPlayerState(player.id)),
        botStates: bots.map((bot) => createBotState(bot.id)),
        utilities: [],
        actions: [],
    };
}
