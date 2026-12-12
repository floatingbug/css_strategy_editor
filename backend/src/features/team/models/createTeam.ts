import { getDb, ObjectId } from '../../../db/mongo.js';
import type { TeamDocument } from '../types.js';

export default async ({
    ownerId,
    team,
}: {
    ownerId: string;
    team: Omit<TeamDocument, 'ownerId'>;
}): Promise<TeamDocument> => {
    const document: TeamDocument = {
        ...team,
        ownerId: new ObjectId(ownerId),
    };

    await getDb().collection<TeamDocument>('teams').insertOne(document);

    return document;
};
