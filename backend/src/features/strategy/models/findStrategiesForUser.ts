import { getDb, ObjectId } from '../../../db/mongo.js';
import type { StrategyDocument } from '../types.js';

export default async ({
    ownerId,
    teamIds,
}: {
    ownerId: string;
    teamIds: string[];
}): Promise<StrategyDocument[]> => {
    const owner = new ObjectId(ownerId);
    const filter = teamIds.length > 0
        ? {
            $or: [
                { ownerId: owner },
                { 'team.id': { $in: teamIds } },
            ],
        }
        : { ownerId: owner };

    return getDb()
        .collection<StrategyDocument>('strategies')
        .find(filter)
        .sort({ updatedAt: -1 })
        .toArray();
};
