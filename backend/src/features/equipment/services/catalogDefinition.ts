import type { StrategyUtilityType } from '../../strategy/types.js';
import type { EquipmentCategoryId, EquipmentSide } from '../types.js';

/**
 * Beschreibt, welche Items in welcher Kategorie angeboten werden. IDs sind
 * stabil und entsprechen den Übersetzungsschlüsseln im Frontend. Preise,
 * Seiten und Kauf-Actions werden in `getCatalog` aus den zentralen Spielregeln
 * abgeleitet.
 */
export type CatalogEntry =
    | { kind: 'weapon'; id: string; weaponId: string }
    | { kind: 'utility'; id: string; utilityType: StrategyUtilityType; side: EquipmentSide }
    | { kind: 'armor'; id: string; withHelmet: boolean; side: EquipmentSide }
    | { kind: 'defuseKit'; id: string; side: EquipmentSide };

export interface CatalogCategoryDefinition {
    id: EquipmentCategoryId;
    entries: readonly CatalogEntry[];
}

export const CATALOG_DEFINITION: readonly CatalogCategoryDefinition[] = [
    {
        id: 'utilities',
        entries: [
            { kind: 'utility', id: 'smoke', utilityType: 'smoke', side: 'both' },
            { kind: 'utility', id: 'flashbang', utilityType: 'flashbang', side: 'both' },
            { kind: 'utility', id: 'he', utilityType: 'he', side: 'both' },
            { kind: 'utility', id: 'molotov', utilityType: 'molotov', side: 'T' },
            { kind: 'utility', id: 'incendiary', utilityType: 'incendiary', side: 'CT' },
            { kind: 'utility', id: 'decoy', utilityType: 'decoy', side: 'both' },
        ],
    },
    {
        id: 'pistols',
        entries: [
            { kind: 'weapon', id: 'glock', weaponId: 'glock' },
            { kind: 'weapon', id: 'usps', weaponId: 'usps' },
            { kind: 'weapon', id: 'p2000', weaponId: 'p2000' },
            { kind: 'weapon', id: 'dualberettas', weaponId: 'dualberettas' },
            { kind: 'weapon', id: 'p250', weaponId: 'p250' },
            { kind: 'weapon', id: 'fiveseven', weaponId: 'fiveseven' },
            { kind: 'weapon', id: 'tec9', weaponId: 'tec9' },
            { kind: 'weapon', id: 'cz75', weaponId: 'cz75' },
            { kind: 'weapon', id: 'deagle', weaponId: 'deagle' },
            { kind: 'weapon', id: 'revolver', weaponId: 'revolver' },
        ],
    },
    {
        id: 'smgs',
        entries: [
            { kind: 'weapon', id: 'mac10', weaponId: 'mac10' },
            { kind: 'weapon', id: 'mp9', weaponId: 'mp9' },
            { kind: 'weapon', id: 'mp7', weaponId: 'mp7' },
            { kind: 'weapon', id: 'mp5sd', weaponId: 'mp5sd' },
            { kind: 'weapon', id: 'ump45', weaponId: 'ump45' },
            { kind: 'weapon', id: 'p90', weaponId: 'p90' },
            { kind: 'weapon', id: 'bizon', weaponId: 'bizon' },
        ],
    },
    {
        id: 'rifles',
        entries: [
            { kind: 'weapon', id: 'galil', weaponId: 'galil' },
            { kind: 'weapon', id: 'famas', weaponId: 'famas' },
            { kind: 'weapon', id: 'ak47', weaponId: 'ak47' },
            { kind: 'weapon', id: 'm4a4', weaponId: 'm4a4' },
            { kind: 'weapon', id: 'm4a1s', weaponId: 'm4a1s' },
            { kind: 'weapon', id: 'sg553', weaponId: 'sg553' },
            { kind: 'weapon', id: 'aug', weaponId: 'aug' },
            { kind: 'weapon', id: 'ssg08', weaponId: 'ssg08' },
            { kind: 'weapon', id: 'awp', weaponId: 'awp' },
            { kind: 'weapon', id: 'g3sg1', weaponId: 'g3sg1' },
            { kind: 'weapon', id: 'scar20', weaponId: 'scar20' },
        ],
    },
    {
        id: 'heavy',
        entries: [
            { kind: 'weapon', id: 'nova', weaponId: 'nova' },
            { kind: 'weapon', id: 'xm1014', weaponId: 'xm1014' },
            { kind: 'weapon', id: 'sawedoff', weaponId: 'sawedoff' },
            { kind: 'weapon', id: 'mag7', weaponId: 'mag7' },
            { kind: 'weapon', id: 'm249', weaponId: 'm249' },
            { kind: 'weapon', id: 'negev', weaponId: 'negev' },
        ],
    },
    {
        id: 'armor',
        entries: [
            { kind: 'armor', id: 'kevlar', withHelmet: false, side: 'both' },
            { kind: 'armor', id: 'kevlarHelmet', withHelmet: true, side: 'both' },
        ],
    },
    {
        id: 'equipment',
        entries: [
            { kind: 'defuseKit', id: 'defuseKit', side: 'CT' },
            { kind: 'weapon', id: 'zeus', weaponId: 'zeus' },
        ],
    },
];
