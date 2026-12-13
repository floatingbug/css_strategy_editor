import type { StrategyUtilityType } from '../types.js';

export const UTILITY_TYPES: readonly StrategyUtilityType[] = [
    'smoke',
    'flashbang',
    'he',
    'molotov',
    'incendiary',
    'decoy',
];

export function isUtilityType(value: string): value is StrategyUtilityType {
    return (UTILITY_TYPES as readonly string[]).includes(value);
}

/**
 * Übersetzt den alten `flash`-Wert in die aktuelle ID. Bestehende Dokumente
 * werden zusätzlich per Migration bereinigt.
 */
export function normalizeUtilityType(value: string): StrategyUtilityType {
    return value === 'flash' ? 'flashbang' : value as StrategyUtilityType;
}
