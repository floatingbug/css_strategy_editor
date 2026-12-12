import { AppError } from '../../../types/errors.js';
import model from '../models/index.js';
import type { StrategyPosition, StrategyResponse } from '../types.js';
import assertStrategyAccess from './assertStrategyAccess.js';
import toStrategyResponse from './toStrategyResponse.js';
import validatePosition from './validatePosition.js';

interface ApplyPlayerPositionInput {
    strategyId: string;
    userId: string;
    stepId: string;
    playerId: string;
    position: StrategyPosition;
    expectedVersion?: number;
}

/**
 * Lädt die Strategie, prüft Zugriff und Referenzen und persistiert die neue
 * Spielerposition. Ohne `expectedVersion` wird bei einem Schreibkonflikt
 * einmal mit dem frisch geladenen Dokument erneut versucht.
 */
export default async function applyPlayerPosition({
    strategyId,
    userId,
    stepId,
    playerId,
    position,
    expectedVersion,
}: ApplyPlayerPositionInput): Promise<StrategyResponse> {
    const attempts = expectedVersion === undefined ? 2 : 1;
    let lastConflict: AppError | null = null;

    for (let attempt = 0; attempt < attempts; attempt += 1) {
        const strategy = await model.findStrategyById({ strategyId });

        if (!strategy) {
            throw new AppError(404, 'Strategy not found');
        }

        await assertStrategyAccess({ strategy, userId });

        if (expectedVersion !== undefined && strategy.version !== expectedVersion) {
            throw new AppError(409, 'Strategy version conflict');
        }

        const step = strategy.steps.find((entry) => entry.id === stepId);

        if (!step) {
            throw new AppError(404, 'Step not found');
        }

        const playerPosition = step.playerPositions.find((entry) => entry.playerId === playerId);

        if (!playerPosition) {
            throw new AppError(404, 'Player position not found');
        }

        validatePosition(position);
        playerPosition.position = position;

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
}
