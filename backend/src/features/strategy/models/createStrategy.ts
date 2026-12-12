import { getDb, ObjectId } from '../../../db/mongo.js';
import type { StrategyCore, StrategyDocument } from '../types.js';

export default async ({
    ownerId,
    strategy,
}: {
    ownerId: string;
    strategy: StrategyCore;
}): Promise<StrategyDocument> => {
    const document: StrategyDocument = {
        ...strategy,
        ownerId: new ObjectId(ownerId),
    };

    await getDb().collection<StrategyDocument>('strategies').insertOne(document);

    return document;
};
