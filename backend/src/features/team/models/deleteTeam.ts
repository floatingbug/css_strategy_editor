import { getDb, ObjectId } from '../../../db/mongo.js';
import type { TeamDocument } from '../types.js';

export default async ({
    teamId,
    ownerId,
}: {
    teamId: string;
    ownerId: string;
}) => {
    return getDb().collection<TeamDocument>('teams').deleteOne({
        _id: teamId,
        ownerId: new ObjectId(ownerId),
    });
};
