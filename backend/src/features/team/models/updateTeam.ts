import { getDb, ObjectId } from '../../../db/mongo.js';
import type { TeamDocument } from '../types.js';

export default async ({
    teamId,
    ownerId,
    version,
    name,
}: {
    teamId: string;
    ownerId: string;
    version: number;
    name: string;
}): Promise<TeamDocument | null> => {
    return getDb()
        .collection<TeamDocument>('teams')
        .findOneAndUpdate(
            {
                _id: teamId,
                ownerId: new ObjectId(ownerId),
                version,
            },
            {
                $set: { name, updatedAt: new Date() },
                $inc: { version: 1 },
            },
            { returnDocument: 'after' }
        );
};
