import { AppError } from '../../../types/errors.js';
import type {
    StrategyBotState,
    StrategyPlayerState,
    StrategyUtilityInventory,
    StrategyWeaponInventory,
} from '../types.js';
import { MAX_ARMOR, MAX_HEALTH, WEAPONS } from '../../../utils/equipmentRules.js';
import { isUtilityType } from './utilityLoadout.js';

function assert(condition: unknown, message: string): asserts condition {
    if (!condition) {
        throw new AppError(400, message);
    }
}

function validateWeapons(weapons: readonly StrategyWeaponInventory[], ownerId: string): void {
    const ids = new Set<string>();

    for (const weapon of weapons) {
        assert(weapon.weaponId.trim().length > 0, `Waffe von ${ownerId} hat keine ID`);
        assert(!ids.has(weapon.weaponId), `Waffen von ${ownerId} müssen eindeutig sein`);
        ids.add(weapon.weaponId);

        assert(
            WEAPONS[weapon.weaponId] !== undefined,
            `Unbekannte Waffe ${weapon.weaponId} bei ${ownerId}`
        );
        assert(
            Number.isInteger(weapon.ammoInMagazine) && weapon.ammoInMagazine >= 0,
            `Munition im Magazin von ${ownerId} ist ungültig`
        );
        assert(
            Number.isInteger(weapon.ammoInReserve) && weapon.ammoInReserve >= 0,
            `Reservemunition von ${ownerId} ist ungültig`
        );
    }
}

function validateUtilities(utilities: readonly StrategyUtilityInventory[], ownerId: string): void {
    const types = new Set<string>();

    for (const utility of utilities) {
        assert(isUtilityType(utility.type), `Utility-Typ von ${ownerId} ist ungültig`);
        assert(!types.has(utility.type), `Utility-Typen von ${ownerId} müssen eindeutig sein`);
        types.add(utility.type);
        assert(
            Number.isInteger(utility.amount) && utility.amount >= 0,
            `Utility-Anzahl von ${ownerId} ist ungültig`
        );
    }
}

function validateValues(
    state: {
        health: number;
        armor: number;
        money: number;
        helmet: boolean;
        defuseKit: boolean;
        weapons: StrategyWeaponInventory[];
        utilities: StrategyUtilityInventory[];
        activeWeaponId: string | null;
    },
    ownerId: string
): void {
    assert(
        Number.isInteger(state.health) && state.health >= 0 && state.health <= MAX_HEALTH,
        `Health von ${ownerId} ist ungültig`
    );
    assert(
        Number.isInteger(state.armor) && state.armor >= 0 && state.armor <= MAX_ARMOR,
        `Armor von ${ownerId} ist ungültig`
    );
    assert(
        Number.isInteger(state.money) && state.money >= 0,
        `Geld von ${ownerId} ist ungültig`
    );
    assert(typeof state.helmet === 'boolean', `Helmet von ${ownerId} ist ungültig`);
    assert(typeof state.defuseKit === 'boolean', `Defuse-Kit von ${ownerId} ist ungültig`);

    validateWeapons(state.weapons, ownerId);
    validateUtilities(state.utilities, ownerId);

    if (state.activeWeaponId !== null) {
        assert(
            state.weapons.some((weapon) => weapon.weaponId === state.activeWeaponId),
            `Aktive Waffe von ${ownerId} ist nicht im Inventar`
        );
    }
}

export function validatePlayerStates(
    states: readonly StrategyPlayerState[],
    playerIds: ReadonlySet<string>,
    stepId: string
): void {
    const ids = new Set<string>();

    for (const state of states) {
        assert(state.playerId.trim().length > 0, `Spieler-ID in ${stepId} darf nicht leer sein`);
        assert(playerIds.has(state.playerId), `Unbekannter Spieler ${state.playerId} in ${stepId}`);
        assert(!ids.has(state.playerId), `Spielerzustände in ${stepId} müssen eindeutig sein`);
        ids.add(state.playerId);
        validateValues(state, state.playerId);
    }

    assert(
        ids.size === playerIds.size,
        `Jeder Spieler in ${stepId} braucht genau einen Zustand`
    );
}

export function validateBotStates(
    states: readonly StrategyBotState[],
    botIds: ReadonlySet<string>,
    stepId: string
): void {
    const ids = new Set<string>();

    for (const state of states) {
        assert(state.botId.trim().length > 0, `Bot-ID in ${stepId} darf nicht leer sein`);
        assert(botIds.has(state.botId), `Unbekannter Bot ${state.botId} in ${stepId}`);
        assert(!ids.has(state.botId), `Bot-Zustände in ${stepId} müssen eindeutig sein`);
        ids.add(state.botId);
        validateValues(state, state.botId);
    }

    assert(ids.size === botIds.size, `Jeder Bot in ${stepId} braucht genau einen Zustand`);
}
