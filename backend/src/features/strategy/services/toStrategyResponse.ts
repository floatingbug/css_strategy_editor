import type {
    StrategyBotState,
    StrategyDocument,
    StrategyPlayerState,
    StrategyResponse,
    StrategyUtility,
    StrategyUtilityInventory,
} from '../types.js';
import { normalizePlayerColor } from './playerColor.js';
import { normalizeUtilityType } from './utilityLoadout.js';

function normalizeUtilityInventory(utility: StrategyUtilityInventory): StrategyUtilityInventory {
    return { ...utility, type: normalizeUtilityType(utility.type) };
}

function normalizePlacedUtility(utility: StrategyUtility): StrategyUtility {
    return { ...utility, type: normalizeUtilityType(utility.type) };
}

function normalizePlayerState(state: StrategyPlayerState): StrategyPlayerState {
    return { ...state, utilities: state.utilities.map(normalizeUtilityInventory) };
}

function normalizeBotState(state: StrategyBotState): StrategyBotState {
    return { ...state, utilities: state.utilities.map(normalizeUtilityInventory) };
}

export default (document: StrategyDocument): StrategyResponse => ({
    id: document._id,
    name: document.name,
    mapId: document.mapId,
    team: {
        id: document.team.id,
        side: document.team.side,
        players: document.team.players.map((player) => ({
            id: player.id,
            name: player.name,
            color: normalizePlayerColor(player.color),
        })),
    },
    bots: document.bots,
    steps: document.steps.map((step) => ({
        ...step,
        playerStates: (step.playerStates ?? []).map(normalizePlayerState),
        botStates: (step.botStates ?? []).map(normalizeBotState),
        utilities: (step.utilities ?? []).map(normalizePlacedUtility),
        actions: step.actions ?? [],
    })),
    createdAt: document.createdAt.toISOString(),
    updatedAt: document.updatedAt.toISOString(),
    version: document.version,
});
