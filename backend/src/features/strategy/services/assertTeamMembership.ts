import { AppError } from '../../../types/errors.js';
import teamServices from '../../team/services/index.js';

export default async ({
    teamId,
    userId,
}: {
    teamId: string;
    userId: string;
}): Promise<void> => {
    const isMember = await teamServices.isTeamMember({ teamId, userId });

    if (!isMember) {
        throw new AppError(400, 'Team not found or user is not a member');
    }
};
