import { getDb } from '../../../db/mongo.js';
import type { StrategyBot, StrategyDocument, StrategyStep, StrategyTeam } from '../types.js';

interface StrategyChanges {
    name: string;
    mapId: string;
    team: StrategyTeam;
    bots: StrategyBot[];
    steps: StrategyStep[];
    updatedAt: Date;
}

export default async ({
    strategyId,
    version,
    changes,
}: {
    strategyId: string;
    version: number;
    changes: StrategyChanges;
}): Promise<StrategyDocument | null> => {
    return getDb()
        .collection<StrategyDocument>('strategies')
        .findOneAndUpdate(
            {
                _id: strategyId,
                version,
            },
            {
                $set: changes,
                $inc: { version: 1 },
            },
            { returnDocument: 'after' }
        );
};
