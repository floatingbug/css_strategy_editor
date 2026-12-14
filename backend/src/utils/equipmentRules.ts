import type { StrategyUtilityType } from '../features/strategy/types.js';

/**
 * Zentrale Spielregeln für Spielerzustände. Preise, Munition und Grenzwerte
 * dürfen nicht in einzelnen Services dupliziert werden.
 */
export const MAX_HEALTH = 100;
export const MAX_ARMOR = 100;
export const MAX_MONEY = 16000;
export const STARTING_MONEY = 800;

export const ARMOR_PRICE = 650;
export const HELMET_PRICE = 350;
export const DEFUSE_KIT_PRICE = 400;

export interface WeaponDefinition {
    price: number;
    magazineSize: number;
    reserveAmmo: number;
}

export const WEAPONS: Readonly<Record<string, WeaponDefinition>> = {
    glock: { price: 200, magazineSize: 20, reserveAmmo: 120 },
    mp9: { price: 1250, magazineSize: 30, reserveAmmo: 120 },
    deagle: { price: 700, magazineSize: 7, reserveAmmo: 35 },
    ak47: { price: 2700, magazineSize: 30, reserveAmmo: 90 },
    m4a1s: { price: 2900, magazineSize: 20, reserveAmmo: 80 },
    awp: { price: 4750, magazineSize: 5, reserveAmmo: 30 },
    zeus: { price: 200, magazineSize: 1, reserveAmmo: 0 },
};

export const UTILITY_PRICES: Readonly<Record<StrategyUtilityType, number>> = {
    smoke: 300,
    flashbang: 200,
    he: 300,
    molotov: 400,
    incendiary: 600,
    decoy: 50,
};
