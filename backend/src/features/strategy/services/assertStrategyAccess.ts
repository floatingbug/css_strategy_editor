import { AppError } from '../../../types/errors.js';
import teamServices from '../../team/services/index.js';
import type { StrategyDocument } from '../types.js';

export default async ({
    strategy,
    userId,
}: {
    strategy: StrategyDocument;
    userId: string;
}): Promise<void> => {
    if (String(strategy.ownerId) === userId) {
        return;
    }

    const isMember = await teamServices.isTeamMember({
        teamId: strategy.team.id,
        userId,
    });

    if (!isMember) {
        throw new AppError(404, 'Strategy not found');
    }
};
