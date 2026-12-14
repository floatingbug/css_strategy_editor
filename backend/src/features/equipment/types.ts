import type { StrategyUtilityType } from '../strategy/types.js';

export type EquipmentCategoryId =
    | 'utilities'
    | 'pistols'
    | 'smgs'
    | 'rifles'
    | 'heavy'
    | 'armor'
    | 'equipment';

export type EquipmentSide = 'T' | 'CT' | 'both';

export type EquipmentPurchaseType =
    | 'buy_weapon'
    | 'buy_utility'
    | 'buy_armor'
    | 'buy_helmet'
    | 'buy_defuse_kit';

export interface EquipmentPurchase {
    type: EquipmentPurchaseType;
    weaponId?: string;
    utilityType?: StrategyUtilityType;
    amount?: number;
}

export interface EquipmentItem {
    id: string;
    price: number;
    side: EquipmentSide;
    utilityType?: StrategyUtilityType;
    purchases: EquipmentPurchase[];
}

export interface EquipmentCategory {
    id: EquipmentCategoryId;
    items: EquipmentItem[];
}

export interface EquipmentCatalog {
    startingMoney: number;
    categories: EquipmentCategory[];
}
