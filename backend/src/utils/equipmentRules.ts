import type { StrategyUtilityType } from '../features/strategy/types.js';
import type { EquipmentSide } from '../features/equipment/types.js';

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

export type WeaponCategory = 'pistols' | 'smgs' | 'rifles' | 'heavy';

export interface WeaponDefinition {
    price: number;
    magazineSize: number;
    reserveAmmo: number;
    side: EquipmentSide;
}

export const WEAPONS: Readonly<Record<string, WeaponDefinition>> = {
    // Pistolen
    glock: { price: 200, magazineSize: 20, reserveAmmo: 120, side: 'T' },
    usps: { price: 200, magazineSize: 12, reserveAmmo: 24, side: 'CT' },
    p2000: { price: 200, magazineSize: 13, reserveAmmo: 52, side: 'CT' },
    dualberettas: { price: 300, magazineSize: 30, reserveAmmo: 120, side: 'both' },
    p250: { price: 300, magazineSize: 13, reserveAmmo: 26, side: 'both' },
    fiveseven: { price: 500, magazineSize: 20, reserveAmmo: 100, side: 'CT' },
    tec9: { price: 500, magazineSize: 18, reserveAmmo: 90, side: 'T' },
    cz75: { price: 500, magazineSize: 12, reserveAmmo: 12, side: 'both' },
    deagle: { price: 700, magazineSize: 7, reserveAmmo: 35, side: 'both' },
    revolver: { price: 600, magazineSize: 8, reserveAmmo: 8, side: 'both' },

    // Maschinenpistolen
    mac10: { price: 1050, magazineSize: 30, reserveAmmo: 100, side: 'T' },
    mp9: { price: 1250, magazineSize: 30, reserveAmmo: 120, side: 'CT' },
    mp7: { price: 1500, magazineSize: 30, reserveAmmo: 120, side: 'both' },
    mp5sd: { price: 1500, magazineSize: 30, reserveAmmo: 120, side: 'both' },
    ump45: { price: 1200, magazineSize: 25, reserveAmmo: 100, side: 'both' },
    p90: { price: 2350, magazineSize: 50, reserveAmmo: 100, side: 'both' },
    bizon: { price: 1400, magazineSize: 64, reserveAmmo: 120, side: 'both' },

    // Gewehre
    galil: { price: 1800, magazineSize: 35, reserveAmmo: 90, side: 'T' },
    famas: { price: 2050, magazineSize: 25, reserveAmmo: 90, side: 'CT' },
    ak47: { price: 2700, magazineSize: 30, reserveAmmo: 90, side: 'T' },
    m4a4: { price: 3100, magazineSize: 30, reserveAmmo: 90, side: 'CT' },
    m4a1s: { price: 2900, magazineSize: 20, reserveAmmo: 80, side: 'CT' },
    sg553: { price: 3000, magazineSize: 30, reserveAmmo: 90, side: 'T' },
    aug: { price: 3300, magazineSize: 30, reserveAmmo: 90, side: 'CT' },
    ssg08: { price: 1700, magazineSize: 10, reserveAmmo: 90, side: 'both' },
    awp: { price: 4750, magazineSize: 5, reserveAmmo: 30, side: 'both' },
    g3sg1: { price: 5000, magazineSize: 20, reserveAmmo: 90, side: 'T' },
    scar20: { price: 5000, magazineSize: 20, reserveAmmo: 90, side: 'CT' },

    // Schwere Waffen
    nova: { price: 1050, magazineSize: 8, reserveAmmo: 32, side: 'both' },
    xm1014: { price: 2000, magazineSize: 7, reserveAmmo: 32, side: 'both' },
    sawedoff: { price: 1100, magazineSize: 7, reserveAmmo: 32, side: 'T' },
    mag7: { price: 1300, magazineSize: 5, reserveAmmo: 32, side: 'CT' },
    m249: { price: 5200, magazineSize: 100, reserveAmmo: 200, side: 'both' },
    negev: { price: 1700, magazineSize: 150, reserveAmmo: 200, side: 'both' },

    // Ausrüstung
    zeus: { price: 200, magazineSize: 1, reserveAmmo: 0, side: 'both' },
};

export const UTILITY_PRICES: Readonly<Record<StrategyUtilityType, number>> = {
    smoke: 300,
    flashbang: 200,
    he: 300,
    molotov: 400,
    incendiary: 600,
    decoy: 50,
};
