import { getDb, ObjectId } from '../../../db/mongo.js';
import type { TeamDocument, TeamMemberDocument } from '../types.js';

export default async ({
    teamId,
    ownerId,
    member,
}: {
    teamId: string;
    ownerId: string;
    member: TeamMemberDocument;
}): Promise<TeamDocument | null> => {
    return getDb()
        .collection<TeamDocument>('teams')
        .findOneAndUpdate(
            {
                _id: teamId,
                ownerId: new ObjectId(ownerId),
            },
            {
                $push: { members: member },
                $set: { updatedAt: new Date() },
                $inc: { version: 1 },
            },
            { returnDocument: 'after' }
        );
};
