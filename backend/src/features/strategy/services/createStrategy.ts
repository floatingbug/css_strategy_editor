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
import createStartBots from './createStartBots.js';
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

    const bots = input.bots.length > 0
        ? input.bots
        : createStartBots(teamWithPlayers.players.length);

    const steps = input.steps.length > 0
        ? withStepStates(input.steps, teamWithPlayers, bots)
        : [createSetupStep(teamWithPlayers, bots)];
    const strategyInput: StrategyInput = { ...input, bots, team: teamWithPlayers, steps };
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
