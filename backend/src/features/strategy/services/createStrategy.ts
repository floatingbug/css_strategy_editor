import { randomUUID } from 'node:crypto';

import teamServices from '../../team/services/index.js';
import model from '../models/index.js';
import type {
    StrategyCore,
    StrategyCreateInput,
    StrategyInput,
    StrategyResponse,
    StrategyTeam,
} from '../types.js';
import assertTeamMembership from './assertTeamMembership.js';
import createSetupStep from './createSetupStep.js';
import { DEFAULT_PLAYER_COLOR } from './playerColor.js';
import toStrategyResponse from './toStrategyResponse.js';
import validateStrategyInput from './validateStrategy.js';
import withStepStates from './withStepStates.js';

export default async ({
    userId,
    input,
}: {
    userId: string;
    input: StrategyCreateInput;
}): Promise<StrategyResponse> => {
    await assertTeamMembership({ teamId: input.team.id, userId });

    const team = await teamServices.getTeam({ teamId: input.team.id, userId });
    const teamWithPlayers: StrategyTeam = {
        id: team.id,
        side: input.team.side,
        players: team.members.map((member) => ({
            id: member.userId,
            name: member.name,
            color: DEFAULT_PLAYER_COLOR,
        })),
    };

    const steps = input.steps.length > 0
        ? withStepStates(input.steps, teamWithPlayers, input.bots)
        : [createSetupStep(teamWithPlayers, input.bots)];
    const strategyInput: StrategyInput = { ...input, team: teamWithPlayers, steps };
    validateStrategyInput(strategyInput);

    const now = new Date();
    const strategy: StrategyCore = {
        _id: `strategy-${randomUUID()}`,
        name: strategyInput.name,
        mapId: strategyInput.mapId,
        team: strategyInput.team,
        bots: strategyInput.bots,
        steps: strategyInput.steps,
        createdAt: now,
        updatedAt: now,
        version: 1,
    };

    const document = await model.createStrategy({ ownerId: userId, strategy });

    return toStrategyResponse(document);
};
