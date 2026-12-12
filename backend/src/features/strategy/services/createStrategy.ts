import { randomUUID } from 'node:crypto';

import model from '../models/index.js';
import type { StrategyCore, StrategyInput, StrategyResponse } from '../types.js';
import assertTeamMembership from './assertTeamMembership.js';
import toStrategyResponse from './toStrategyResponse.js';
import validateStrategyInput from './validateStrategy.js';

export default async ({
    userId,
    input,
}: {
    userId: string;
    input: StrategyInput;
}): Promise<StrategyResponse> => {
    validateStrategyInput(input);
    await assertTeamMembership({ teamId: input.team.id, userId });

    const now = new Date();
    const strategy: StrategyCore = {
        _id: `strategy-${randomUUID()}`,
        name: input.name,
        mapId: input.mapId,
        team: input.team,
        bots: input.bots,
        steps: input.steps,
        createdAt: now,
        updatedAt: now,
        version: 1,
    };

    const document = await model.createStrategy({ ownerId: userId, strategy });

    return toStrategyResponse(document);
};
