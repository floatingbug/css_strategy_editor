import { AppError } from '../../../types/errors.js';
import model from '../models/index.js';
import type { TeamResponse } from '../types.js';
import buildTeamResponse from './buildTeamResponse.js';

export default async ({
    teamId,
    userId,
    memberId,
}: {
    teamId: string;
    userId: string;
    memberId: string;
}): Promise<TeamResponse> => {
    const team = await model.findTeamById({ teamId });

    if (!team) {
        throw new AppError(404, 'Team not found');
    }

    if (String(team.ownerId) !== userId) {
        throw new AppError(404, 'Team not found');
    }

    if (String(team.ownerId) === memberId) {
        throw new AppError(400, 'Owner cannot be removed');
    }

    if (!team.members.some((member) => String(member.userId) === memberId)) {
        throw new AppError(404, 'Team member not found');
    }

    const updated = await model.removeMember({
        teamId,
        ownerId: userId,
        userId: memberId,
    });

    if (!updated) {
        throw new AppError(404, 'Team not found');
    }

    return buildTeamResponse(updated);
};
