import {
    ARMOR_PRICE,
    DEFUSE_KIT_PRICE,
    HELMET_PRICE,
    STARTING_MONEY,
    UTILITY_PRICES,
    WEAPONS,
} from '../../../utils/equipmentRules.js';
import type { EquipmentCatalog, EquipmentItem } from '../types.js';
import { CATALOG_DEFINITION } from './catalogDefinition.js';
import type { CatalogEntry } from './catalogDefinition.js';

export function toItem(entry: CatalogEntry): EquipmentItem {
    switch (entry.kind) {
        case 'weapon': {
            const definition = WEAPONS[entry.weaponId];

            if (!definition) {
                throw new Error(`Unbekannte Waffe ${entry.weaponId} im Equipment-Katalog`);
            }

            return {
                id: entry.id,
                price: definition.price,
                side: definition.side,
                purchases: [{ type: 'buy_weapon', weaponId: entry.weaponId }],
            };
        }

        case 'utility':
            return {
                id: entry.id,
                price: UTILITY_PRICES[entry.utilityType],
                side: entry.side,
                utilityType: entry.utilityType,
                purchases: [{ type: 'buy_utility', utilityType: entry.utilityType }],
            };

        case 'armor':
            return {
                id: entry.id,
                price: ARMOR_PRICE + (entry.withHelmet ? HELMET_PRICE : 0),
                side: entry.side,
                purchases: entry.withHelmet
                    ? [{ type: 'buy_armor' }, { type: 'buy_helmet' }]
                    : [{ type: 'buy_armor' }],
            };

        case 'defuseKit':
            return {
                id: entry.id,
                price: DEFUSE_KIT_PRICE,
                side: entry.side,
                purchases: [{ type: 'buy_defuse_kit' }],
            };
    }
}

export default function getCatalog(): EquipmentCatalog {
    return {
        startingMoney: STARTING_MONEY,
        categories: CATALOG_DEFINITION.map((category) => ({
            id: category.id,
            items: category.entries.map(toItem),
        })),
    };
}
