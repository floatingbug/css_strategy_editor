import { AppError } from '../../../types/errors.js';
import type { StrategyUtilityType } from '../types.js';

export const UTILITY_TYPES: readonly StrategyUtilityType[] = ['smoke', 'flash', 'molotov', 'he'];

export function isUtilityType(value: string): value is StrategyUtilityType {
    return (UTILITY_TYPES as readonly string[]).includes(value);
}

/**
 * Prüft das Utility-Loadout eines Spielers: nur bekannte Typen und jeden Typ
 * höchstens einmal.
 */
export default function validateUtilityLoadout(
    utilities: readonly StrategyUtilityType[],
    playerId: string
): void {
    const seen = new Set<string>();

    for (const utility of utilities) {
        if (!isUtilityType(utility)) {
            throw new AppError(400, `Utility-Typ von ${playerId} ist ungültig`);
        }

        if (seen.has(utility)) {
            throw new AppError(400, `Utility-Typen von ${playerId} müssen eindeutig sein`);
        }

        seen.add(utility);
    }
}
