import { AppError } from '../../../types/errors.js';
import model from '../models/index.js';
import type { StrategyResponse, StrategyUpdateInput } from '../types.js';
import assertStrategyAccess from './assertStrategyAccess.js';
import assertTeamMembership from './assertTeamMembership.js';
import toStrategyResponse from './toStrategyResponse.js';
import validateStrategyInput from './validateStrategy.js';
import withStepStates from './withStepStates.js';

export default async ({
    strategyId,
    userId,
    input,
}: {
    strategyId: string;
    userId: string;
    input: StrategyUpdateInput;
}): Promise<StrategyResponse> => {
    const normalizedInput: StrategyUpdateInput = {
        ...input,
        steps: withStepStates(input.steps, input.team, input.bots),
    };

    validateStrategyInput(normalizedInput);

    const existing = await model.findStrategyById({ strategyId });

    if (!existing) {
        throw new AppError(404, 'Strategy not found');
    }

    await assertStrategyAccess({ strategy: existing, userId });
    await assertTeamMembership({ teamId: input.team.id, userId });

    if (existing.version !== input.version) {
        throw new AppError(409, 'Strategy version conflict');
    }

    const document = await model.replaceStrategy({
        strategyId,
        version: input.version,
        changes: {
            name: input.name,
            mapId: input.mapId,
            team: input.team,
            bots: input.bots,
            steps: normalizedInput.steps,
            updatedAt: new Date(),
        },
    });

    if (!document) {
        throw new AppError(409, 'Strategy version conflict');
    }

    return toStrategyResponse(document);
};
