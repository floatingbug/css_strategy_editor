import type { StrategyStep, StrategyTeam } from '../types.js';

/**
 * Erzeugt den leeren Startschritt einer neuen Strategie. Alle Team-Spieler
 * sind enthalten, ihre Position wird erst im Editor gesetzt.
 */
export default function createSetupStep(team: StrategyTeam): StrategyStep {
    return {
        id: 'step-1',
        name: 'Setup',
        order: 0,
        playerPositions: team.players.map((player) => ({
            playerId: player.id,
            position: null,
        })),
        botPositions: [],
        utilities: [],
    };
}
