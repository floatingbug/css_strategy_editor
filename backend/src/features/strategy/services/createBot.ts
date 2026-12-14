import { randomUUID } from 'node:crypto';

import { AppError } from '../../../types/errors.js';
import model from '../models/index.js';
import type { StrategyBot, StrategyBotCreateInput, StrategyResponse } from '../types.js';
import assertStrategyAccess from './assertStrategyAccess.js';
import { createBotState } from './createSetupStep.js';
import toStrategyResponse from './toStrategyResponse.js';

/**
 * Legt einen neuen Bot an. Für jeden bestehenden Schritt entstehen ein
 * Positionseintrag (zunächst unplatziert) und ein Startzustand, damit die
 * Invarianten "ein Eintrag pro Bot und Schritt" gelten.
 */
export default async ({
    strategyId,
    userId,
    input,
}: {
    strategyId: string;
    userId: string;
    input: StrategyBotCreateInput;
}): Promise<StrategyResponse> => {
    const name = input.name.trim();

    if (name.length === 0) {
        throw new AppError(400, 'Bot-Name darf nicht leer sein');
    }

    const botId = `bot-${randomUUID()}`;
    let lastConflict: AppError | null = null;

    for (let attempt = 0; attempt < 2; attempt += 1) {
        const strategy = await model.findStrategyById({ strategyId });

        if (!strategy) {
            throw new AppError(404, 'Strategy not found');
        }

        await assertStrategyAccess({ strategy, userId });

        const bot: StrategyBot = { id: botId, name };
        const steps = strategy.steps.map((step) => ({
            ...step,
            botPositions: [
                ...(step.botPositions ?? []),
                { botId, position: null },
            ],
            botStates: [
                ...(step.botStates ?? []),
                createBotState(botId),
            ],
        }));

        const document = await model.replaceStrategy({
            strategyId,
            version: strategy.version,
            changes: {
                name: strategy.name,
                mapId: strategy.mapId,
                team: strategy.team,
                bots: [...(strategy.bots ?? []), bot],
                steps,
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
