import { getDb, ObjectId } from '../../../db/mongo.js';
import type { TeamDocument } from '../types.js';

export default async ({
    teamId,
    ownerId,
    userId,
}: {
    teamId: string;
    ownerId: string;
    userId: string;
}): Promise<TeamDocument | null> => {
    return getDb()
        .collection<TeamDocument>('teams')
        .findOneAndUpdate(
            {
                _id: teamId,
                ownerId: new ObjectId(ownerId),
            },
            {
                $pull: { members: { userId: new ObjectId(userId) } },
                $set: { updatedAt: new Date() },
                $inc: { version: 1 },
            },
            { returnDocument: 'after' }
        );
};
