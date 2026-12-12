import { AppError } from '../../../types/errors.js';
import model from '../models/index.js';
import type { TeamResponse } from '../types.js';
import buildTeamResponse from './buildTeamResponse.js';

export default async ({
    teamId,
    userId,
}: {
    teamId: string;
    userId: string;
}): Promise<TeamResponse> => {
    const team = await model.findTeamById({ teamId });

    if (!team?.members.some((member) => String(member.userId) === userId)) {
        throw new AppError(404, 'Team not found');
    }

    return buildTeamResponse(team);
};
