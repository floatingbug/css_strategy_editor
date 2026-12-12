import { AppError } from '../../../types/errors.js';
import model from '../models/index.js';

export default async ({
    teamId,
    userId,
}: {
    teamId: string;
    userId: string;
}): Promise<void> => {
    const team = await model.findTeamById({ teamId });

    if (!team) {
        throw new AppError(404, 'Team not found');
    }

    if (String(team.ownerId) !== userId) {
        throw new AppError(404, 'Team not found');
    }

    await model.deleteTeam({ teamId, ownerId: userId });
};
