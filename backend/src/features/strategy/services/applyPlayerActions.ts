import { AppError } from '../../../types/errors.js';
import type {
    StrategyPlayerAction,
    StrategyPlayerState,
    StrategyUtilityInventory,
    StrategyWeaponInventory,
} from '../types.js';
import {
    ARMOR_PRICE,
    DEFUSE_KIT_PRICE,
    HELMET_PRICE,
    MAX_ARMOR,
    UTILITY_PRICES,
    WEAPONS,
} from '../../../utils/equipmentRules.js';
import { isUtilityType } from './utilityLoadout.js';

export interface ApplyPlayerActionsInput {
    playerStates: readonly StrategyPlayerState[];
    actions: readonly StrategyPlayerAction[];
}

export interface ApplyPlayerActionsOutput {
    playerStates: StrategyPlayerState[];
}

function cloneState(state: StrategyPlayerState): StrategyPlayerState {
    return {
        ...state,
        weapons: state.weapons.map((weapon) => ({ ...weapon })),
        utilities: state.utilities.map((utility) => ({ ...utility })),
    };
}

function findState(states: StrategyPlayerState[], playerId: string): StrategyPlayerState {
    const state = states.find((entry) => entry.playerId === playerId);

    if (!state) {
        throw new AppError(400, `Unbekannter Spieler ${playerId} in Action`);
    }

    return state;
}

function findWeapon(state: StrategyPlayerState, weaponId: string): StrategyWeaponInventory {
    const weapon = state.weapons.find((entry) => entry.weaponId === weaponId);

    if (!weapon) {
        throw new AppError(400, `Spieler ${state.playerId} besitzt die Waffe ${weaponId} nicht`);
    }

    return weapon;
}

function spendMoney(state: StrategyPlayerState, price: number, label: string): void {
    if (state.money < price) {
        throw new AppError(400, `Spieler ${state.playerId} hat nicht genug Geld für ${label}`);
    }

    state.money -= price;
}

function addUtility(state: StrategyPlayerState, utilityType: StrategyUtilityInventory['type'], amount: number): void {
    const inventory = state.utilities.find((entry) => entry.type === utilityType);

    if (inventory) {
        inventory.amount += amount;
        return;
    }

    state.utilities.push({ type: utilityType, amount });
}

/**
 * Wendet die Actions eines Schritts auf dessen Spielerzustände an und liefert
 * den Zustand für den darauffolgenden Schritt. Die Eingabe wird nicht mutiert.
 */
export default function applyPlayerActions({
    playerStates,
    actions,
}: ApplyPlayerActionsInput): ApplyPlayerActionsOutput {
    const states = playerStates.map(cloneState);

    for (const action of actions) {
        const state = findState(states, action.playerId);

        switch (action.type) {
            case 'throw_utility': {
                if (!isUtilityType(action.utilityType)) {
                    throw new AppError(400, `Unbekannter Utility-Typ ${action.utilityType}`);
                }

                const inventory = state.utilities.find((entry) => entry.type === action.utilityType);

                if (!inventory || inventory.amount < 1) {
                    throw new AppError(
                        400,
                        `Spieler ${state.playerId} besitzt keine ${action.utilityType} zum Werfen`
                    );
                }

                inventory.amount -= 1;
                state.utilities = state.utilities.filter((entry) => entry.amount > 0);
                break;
            }

            case 'fire_weapon': {
                if (!Number.isInteger(action.shots) || action.shots < 1) {
                    throw new AppError(400, 'Anzahl der Schüsse ist ungültig');
                }

                const weapon = findWeapon(state, action.weaponId);

                if (weapon.ammoInMagazine < action.shots) {
                    throw new AppError(
                        400,
                        `Spieler ${state.playerId} hat nicht genug Munition für ${action.weaponId}`
                    );
                }

                weapon.ammoInMagazine -= action.shots;
                break;
            }

            case 'take_damage': {
                if (
                    !Number.isInteger(action.healthDamage)
                    || action.healthDamage < 0
                    || !Number.isInteger(action.armorDamage)
                    || action.armorDamage < 0
                ) {
                    throw new AppError(400, 'Schadenswerte sind ungültig');
                }

                state.health = Math.max(0, state.health - action.healthDamage);
                state.armor = Math.max(0, state.armor - action.armorDamage);
                break;
            }

            case 'reload': {
                const weapon = findWeapon(state, action.weaponId);

                const definition = WEAPONS[weapon.weaponId];

                if (!definition) {
                    throw new AppError(400, `Unbekannte Waffe ${weapon.weaponId}`);
                }

                const missing = definition.magazineSize - weapon.ammoInMagazine;
                const moved = Math.min(missing, weapon.ammoInReserve);

                weapon.ammoInMagazine += moved;
                weapon.ammoInReserve -= moved;
                break;
            }

            case 'buy_weapon': {
                const definition = WEAPONS[action.weaponId];

                if (!definition) {
                    throw new AppError(400, `Unbekannte Waffe ${action.weaponId}`);
                }

                if (state.weapons.some((entry) => entry.weaponId === action.weaponId)) {
                    throw new AppError(
                        400,
                        `Spieler ${state.playerId} besitzt die Waffe ${action.weaponId} bereits`
                    );
                }

                spendMoney(state, definition.price, action.weaponId);
                state.weapons.push({
                    weaponId: action.weaponId,
                    ammoInMagazine: definition.magazineSize,
                    ammoInReserve: definition.reserveAmmo,
                });

                if (!state.activeWeaponId) {
                    state.activeWeaponId = action.weaponId;
                }

                break;
            }

            case 'buy_utility': {
                if (!isUtilityType(action.utilityType)) {
                    throw new AppError(400, `Unbekannter Utility-Typ ${action.utilityType}`);
                }

                const amount = action.amount ?? 1;

                if (!Number.isInteger(amount) || amount < 1) {
                    throw new AppError(400, 'Anzahl der Utilities ist ungültig');
                }

                if (state.utilities.some((entry) => entry.type === action.utilityType && entry.amount > 0)) {
                    throw new AppError(
                        400,
                        `Spieler ${state.playerId} besitzt bereits ${action.utilityType}`
                    );
                }

                spendMoney(state, UTILITY_PRICES[action.utilityType] * amount, action.utilityType);
                addUtility(state, action.utilityType, amount);
                break;
            }

            case 'buy_armor': {
                spendMoney(state, ARMOR_PRICE, 'Armor');
                state.armor = MAX_ARMOR;
                break;
            }

            case 'buy_helmet': {
                if (state.helmet) {
                    throw new AppError(400, `Spieler ${state.playerId} besitzt bereits einen Helm`);
                }

                spendMoney(state, HELMET_PRICE, 'Helm');
                state.helmet = true;
                break;
            }

            case 'buy_defuse_kit': {
                if (state.defuseKit) {
                    throw new AppError(400, `Spieler ${state.playerId} besitzt bereits ein Defuse-Kit`);
                }

                spendMoney(state, DEFUSE_KIT_PRICE, 'Defuse-Kit');
                state.defuseKit = true;
                break;
            }

            default: {
                const exhaustive: never = action;
                throw new AppError(400, `Unbekannte Action ${String(exhaustive)}`);
            }
        }
    }

    return { playerStates: states };
}
