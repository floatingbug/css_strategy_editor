import { AppError } from '../../../types/errors.js';
import model from '../models/index.js';
import type { StrategyPlayerUpdateInput, StrategyResponse } from '../types.js';
import assertStrategyAccess from './assertStrategyAccess.js';
import { isValidPlayerColor } from './playerColor.js';
import toStrategyResponse from './toStrategyResponse.js';
import validateUtilityLoadout from './utilityLoadout.js';

/**
 * Aktualisiert Farbe und/oder Utility-Loadout eines Spielers. Es wird immer der
 * frische Strategie-Stand geladen; bei einem Schreibkonflikt wird einmal erneut
 * versucht, damit parallele Positionsänderungen den Save nicht blockieren.
 */
export default async ({
    strategyId,
    userId,
    playerId,
    input,
}: {
    strategyId: string;
    userId: string;
    playerId: string;
    input: StrategyPlayerUpdateInput;
}): Promise<StrategyResponse> => {
    const hasColor = input.color !== undefined;
    const hasUtilities = input.utilities !== undefined;

    if (!hasColor && !hasUtilities) {
        throw new AppError(400, 'Es muss mindestens eine Spieler-Eigenschaft angegeben werden');
    }

    if (hasColor && !isValidPlayerColor(input.color!)) {
        throw new AppError(400, 'Farbe ist ungültig');
    }

    if (hasUtilities) {
        validateUtilityLoadout(input.utilities!, playerId);
    }

    let lastConflict: AppError | null = null;

    for (let attempt = 0; attempt < 2; attempt += 1) {
        const strategy = await model.findStrategyById({ strategyId });

        if (!strategy) {
            throw new AppError(404, 'Strategy not found');
        }

        await assertStrategyAccess({ strategy, userId });

        const player = strategy.team.players.find((entry) => entry.id === playerId);

        if (!player) {
            throw new AppError(404, 'Player not found');
        }

        if (hasColor) {
            player.color = input.color!;
        }

        if (hasUtilities) {
            player.utilities = [...input.utilities!];
        }

        const document = await model.replaceStrategy({
            strategyId,
            version: strategy.version,
            changes: {
                name: strategy.name,
                mapId: strategy.mapId,
                team: strategy.team,
                bots: strategy.bots,
                steps: strategy.steps,
                updatedAt: new Date(),
            },
        });

        if (document) {
            return toStrategyResponse(document);
        }

        lastConflict = new AppError(409, 'Strategy version conflict');
    }

    throw lastConflict ?? new AppError(409, 'Strategy version conflict');
};
