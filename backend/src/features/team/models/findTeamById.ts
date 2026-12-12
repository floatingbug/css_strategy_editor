import { getDb } from '../../../db/mongo.js';
import type { TeamDocument } from '../types.js';

export default async ({ teamId }: { teamId: string }): Promise<TeamDocument | null> => {
    return getDb().collection<TeamDocument>('teams').findOne({ _id: teamId });
};
