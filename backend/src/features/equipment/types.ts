import type { StrategyUtilityType } from '../strategy/types.js';

export type EquipmentCategoryId = 'utilities' | 'weapons' | 'armor' | 'equipment';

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
