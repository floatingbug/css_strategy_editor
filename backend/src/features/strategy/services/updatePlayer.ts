import { AppError } from '../../../types/errors.js';
import model from '../models/index.js';
import type { StrategyPlayerUpdateInput, StrategyResponse } from '../types.js';
import assertStrategyAccess from './assertStrategyAccess.js';
import { isValidPlayerColor } from './playerColor.js';
import toStrategyResponse from './toStrategyResponse.js';

/**
 * Aktualisiert die Farbe eines Spielers. Spielzustände gehören in die
 * `playerStates` der Schritte und werden dort über Actions verändert.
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
    if (input.color === undefined) {
        throw new AppError(400, 'Es muss eine Spieler-Eigenschaft angegeben werden');
    }

    if (!isValidPlayerColor(input.color)) {
        throw new AppError(400, 'Farbe ist ungültig');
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

        player.color = input.color;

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
