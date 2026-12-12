import { getDb, ObjectId } from '../../../db/mongo.js';
import type { TeamDocument } from '../types.js';

export default async ({ userId }: { userId: string }): Promise<TeamDocument[]> => {
    return getDb()
        .collection<TeamDocument>('teams')
        .find({ 'members.userId': new ObjectId(userId) })
        .sort({ updatedAt: -1 })
        .toArray();
};
