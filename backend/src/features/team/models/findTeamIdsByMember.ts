import { getDb, ObjectId } from '../../../db/mongo.js';
import type { TeamDocument } from '../types.js';

export default async ({ userId }: { userId: string }): Promise<string[]> => {
    const teams = await getDb()
        .collection<TeamDocument>('teams')
        .find({ 'members.userId': new ObjectId(userId) }, { projection: { _id: 1 } })
        .toArray();

    return teams.map((team) => team._id);
};
