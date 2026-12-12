import { AppError } from '../../../types/errors.js';
import { ObjectId } from '../../../db/mongo.js';
import userServices from '../../user/services/index.js';
import model from '../models/index.js';
import type { TeamResponse } from '../types.js';
import buildTeamResponse from './buildTeamResponse.js';

export default async ({
    teamId,
    userId,
    identifier,
}: {
    teamId: string;
    userId: string;
    identifier: string;
}): Promise<TeamResponse> => {
    const team = await model.findTeamById({ teamId });

    if (!team) {
        throw new AppError(404, 'Team not found');
    }

    if (String(team.ownerId) !== userId) {
        throw new AppError(404, 'Team not found');
    }

    const user = await userServices.findByIdentifier({ identifier });

    if (!user) {
        throw new AppError(404, 'User not found');
    }

    if (team.members.some((member) => String(member.userId) === user.id)) {
        throw new AppError(409, 'User is already a team member');
    }

    const updated = await model.addMember({
        teamId,
        ownerId: userId,
        member: {
            userId: new ObjectId(user.id),
            role: 'member',
            joinedAt: new Date(),
        },
    });

    if (!updated) {
        throw new AppError(404, 'Team not found');
    }

    return buildTeamResponse(updated);
};
