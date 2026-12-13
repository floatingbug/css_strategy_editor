import { AppError } from '../../../types/errors.js';
import type { StrategyUtility, StrategyUtilityType } from '../types.js';
import validatePosition from './validatePosition.js';

const utilityTypes: readonly StrategyUtilityType[] = ['smoke', 'flash', 'molotov', 'he'];

/**
 * Prüft die Utility-Würfe eines Strategie-Schritts: eindeutige IDs, gültiger
 * Typ, normalisierte Zielposition und ein bekannter Werfer (oder kein Werfer).
 */
export default function validateUtilities(
    utilities: readonly StrategyUtility[],
    playerIds: ReadonlySet<string>,
    stepId: string
): void {
    const ids = new Set<string>();

    for (const utility of utilities) {
        if (!utility.id.trim()) {
            throw new AppError(400, `Utility-ID in ${stepId} darf nicht leer sein`);
        }

        if (ids.has(utility.id)) {
            throw new AppError(400, `Utility-IDs in ${stepId} müssen eindeutig sein`);
        }

        ids.add(utility.id);

        if (!utilityTypes.includes(utility.type)) {
            throw new AppError(400, `Utility-Typ von ${utility.id} in ${stepId} ist ungültig`);
        }

        try {
            validatePosition(utility.position);
        }
        catch (error) {
            if (!(error instanceof AppError)) {
                throw error;
            }

            throw new AppError(
                400,
                `Zielposition von ${utility.id} muss normalisierte Koordinaten zwischen 0 und 1 enthalten`
            );
        }

        if (utility.playerId !== null && !playerIds.has(utility.playerId)) {
            throw new AppError(
                400,
                `Unbekannter Spieler ${utility.playerId} bei Utility ${utility.id} in ${stepId}`
            );
        }
    }
}
