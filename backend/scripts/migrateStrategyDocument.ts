import type {
    StrategyBotState,
    StrategyDocument,
    StrategyPlayerState,
    StrategyStep,
    StrategyTeam,
    StrategyTeamPlayer,
    StrategyUtility,
    StrategyUtilityInventory,
    StrategyUtilityType,
    StrategyWeaponInventory,
} from '../src/features/strategy/types.js';
import { createBotState, createPlayerState } from '../src/features/strategy/services/createSetupStep.js';
import { normalizeUtilityType } from '../src/features/strategy/services/utilityLoadout.js';

interface LegacyPlayer extends StrategyTeamPlayer {
    utilities?: string[];
}

interface LegacyStep extends Partial<StrategyStep> {
    id: string;
    name: string;
    order: number;
    playerPositions: StrategyStep['playerPositions'];
    botPositions: StrategyStep['botPositions'];
    playerStates?: StrategyPlayerState[];
    botStates?: StrategyBotState[];
    utilities?: StrategyUtility[];
    actions?: StrategyStep['actions'];
}

export interface LegacyStrategyDocument extends Omit<StrategyDocument, 'team' | 'steps'> {
    team: Omit<StrategyTeam, 'players'> & { players: LegacyPlayer[] };
    steps: LegacyStep[];
}

function normalizeUtilities(utilities: readonly string[]): StrategyUtilityInventory[] {
    const amounts = new Map<StrategyUtilityType, number>();

    for (const utility of utilities) {
        const type = normalizeUtilityType(utility);
        amounts.set(type, (amounts.get(type) ?? 0) + 1);
    }

    return [...amounts.entries()].map(([type, amount]) => ({ type, amount }));
}

function mergeUtilities(
    state: StrategyPlayerState,
    utilities: readonly StrategyUtilityInventory[]
): StrategyPlayerState {
    const merged = [...state.utilities];

    for (const utility of utilities) {
        const existing = merged.find((entry) => entry.type === utility.type);

        if (existing) {
            existing.amount += utility.amount;
        }
        else
        {
            merged.push({ ...utility });
        }
    }

    return { ...state, utilities: merged };
}

function normalizePlayerState(state: StrategyPlayerState): StrategyPlayerState {
    return {
        ...state,
        weapons: state.weapons as StrategyWeaponInventory[],
        utilities: state.utilities.map((utility) => ({
            ...utility,
            type: normalizeUtilityType(utility.type),
        })),
    };
}

function normalizeBotState(state: StrategyBotState): StrategyBotState {
    return {
        ...state,
        weapons: state.weapons as StrategyWeaponInventory[],
        utilities: state.utilities.map((utility) => ({
            ...utility,
            type: normalizeUtilityType(utility.type),
        })),
    };
}

/**
 * Erzeugt aus einem möglicherweise alten Strategy-Dokument das aktuelle
 * Zustandsmodell. Die Funktion ist idempotent und mutiert die Eingabe nicht.
 */
export default function migrateStrategyDocument(document: LegacyStrategyDocument): {
    team: StrategyTeam;
    steps: StrategyStep[];
} {
    const orderedSteps = [...document.steps].sort((first, second) => first.order - second.order);
    const firstStepId = orderedSteps[0]?.id;
    const legacyLoadouts = new Map(
        document.team.players.map((player) => [player.id, player.utilities ?? []])
    );

    const team: StrategyTeam = {
        id: document.team.id,
        side: document.team.side,
        players: document.team.players.map((player) => ({
            id: player.id,
            name: player.name,
            color: player.color,
        })),
    };

    const steps: StrategyStep[] = document.steps.map((step) => {
        const existingStates = step.playerStates ?? [];

        let playerStates = existingStates.length
            ? existingStates.map(normalizePlayerState)
            : team.players.map((player) => createPlayerState(player.id));

        if (step.id === firstStepId) {
            playerStates = playerStates.map((state) => {
                const legacy = legacyLoadouts.get(state.playerId) ?? [];

                if (legacy.length === 0) {
                    return state;
                }

                return mergeUtilities(state, normalizeUtilities(legacy));
            });
        }

        const botStates = step.botStates?.length
            ? step.botStates.map(normalizeBotState)
            : document.bots.map((bot) => createBotState(bot.id));

        const botPositions = document.bots.map((bot) => {
            const existing = (step.botPositions ?? []).find((entry) => entry.botId === bot.id);

            return existing ?? { botId: bot.id, position: null };
        });

        const utilities: StrategyUtility[] = (step.utilities ?? []).map((utility) => ({
            ...utility,
            type: normalizeUtilityType(utility.type),
        }));

        return {
            ...step,
            botPositions,
            playerStates,
            botStates,
            utilities,
            actions: step.actions ?? [],
        };
    });

    return { team, steps };
}
