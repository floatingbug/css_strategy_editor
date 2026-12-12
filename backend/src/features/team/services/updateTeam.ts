import { AppError } from '../../../types/errors.js';
import model from '../models/index.js';
import type { TeamResponse, TeamUpdateInput } from '../types.js';
import buildTeamResponse from './buildTeamResponse.js';
import validateTeamName from './validateTeamName.js';

export default async ({
    teamId,
    userId,
    input,
}: {
    teamId: string;
    userId: string;
    input: TeamUpdateInput;
}): Promise<TeamResponse> => {
    const team = await model.findTeamById({ teamId });

    if (!team) {
        throw new AppError(404, 'Team not found');
    }

    if (String(team.ownerId) !== userId) {
        throw new AppError(404, 'Team not found');
    }

    if (team.version !== input.version) {
        throw new AppError(409, 'Team version conflict');
    }

    const updated = await model.updateTeam({
        teamId,
        ownerId: userId,
        version: input.version,
        name: validateTeamName(input.name),
    });

    if (!updated) {
        throw new AppError(409, 'Team version conflict');
    }

    return buildTeamResponse(updated);
};
