import type { StrategyUtilityType } from '../../strategy/types.js';
import type { EquipmentCategoryId } from '../types.js';

/**
 * Beschreibt, welche Items in welcher Kategorie angeboten werden. IDs sind
 * stabil und entsprechen den Übersetzungsschlüsseln im Frontend. Preise und
 * Kauf-Actions werden in `getCatalog` aus den zentralen Spielregeln abgeleitet.
 */
export type CatalogEntry =
    | { kind: 'weapon'; id: string; weaponId: string }
    | { kind: 'utility'; id: string; utilityType: StrategyUtilityType }
    | { kind: 'armor'; id: string; withHelmet: boolean }
    | { kind: 'defuseKit'; id: string };

export interface CatalogCategoryDefinition {
    id: EquipmentCategoryId;
    entries: readonly CatalogEntry[];
}

export const CATALOG_DEFINITION: readonly CatalogCategoryDefinition[] = [
    {
        id: 'utilities',
        entries: [
            { kind: 'utility', id: 'smoke', utilityType: 'smoke' },
            { kind: 'utility', id: 'flashbang', utilityType: 'flashbang' },
            { kind: 'utility', id: 'he', utilityType: 'he' },
            { kind: 'utility', id: 'molotov', utilityType: 'molotov' },
            { kind: 'utility', id: 'incendiary', utilityType: 'incendiary' },
            { kind: 'utility', id: 'decoy', utilityType: 'decoy' },
        ],
    },
    {
        id: 'weapons',
        entries: [
            { kind: 'weapon', id: 'glock', weaponId: 'glock' },
            { kind: 'weapon', id: 'mp9', weaponId: 'mp9' },
            { kind: 'weapon', id: 'ak47', weaponId: 'ak47' },
            { kind: 'weapon', id: 'm4a1s', weaponId: 'm4a1s' },
            { kind: 'weapon', id: 'deagle', weaponId: 'deagle' },
            { kind: 'weapon', id: 'awp', weaponId: 'awp' },
        ],
    },
    {
        id: 'armor',
        entries: [
            { kind: 'armor', id: 'kevlar', withHelmet: false },
            { kind: 'armor', id: 'kevlarHelmet', withHelmet: true },
        ],
    },
    {
        id: 'equipment',
        entries: [
            { kind: 'defuseKit', id: 'defuseKit' },
            { kind: 'weapon', id: 'zeus', weaponId: 'zeus' },
        ],
    },
];
