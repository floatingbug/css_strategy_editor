import { AppError } from '../../../types/errors.js';
import model from '../models/index.js';
import type { StrategyBotUpdateInput, StrategyResponse } from '../types.js';
import assertStrategyAccess from './assertStrategyAccess.js';
import toStrategyResponse from './toStrategyResponse.js';

/**
 * Benennt einen Bot um. Positionen und Zustände bleiben unverändert.
 */
export default async ({
    strategyId,
    userId,
    botId,
    input,
}: {
    strategyId: string;
    userId: string;
    botId: string;
    input: StrategyBotUpdateInput;
}): Promise<StrategyResponse> => {
    const name = input.name.trim();

    if (name.length === 0) {
        throw new AppError(400, 'Bot-Name darf nicht leer sein');
    }

    let lastConflict: AppError | null = null;

    for (let attempt = 0; attempt < 2; attempt += 1) {
        const strategy = await model.findStrategyById({ strategyId });

        if (!strategy) {
            throw new AppError(404, 'Strategy not found');
        }

        await assertStrategyAccess({ strategy, userId });

        const bot = (strategy.bots ?? []).find((entry) => entry.id === botId);

        if (!bot) {
            throw new AppError(404, 'Bot not found');
        }

        bot.name = name;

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
