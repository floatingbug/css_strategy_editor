import { getDb } from '../../../db/mongo.js';
import type { StrategyDocument } from '../types.js';

export default async ({ strategyId }: { strategyId: string }): Promise<StrategyDocument | null> => {
    return getDb().collection<StrategyDocument>('strategies').findOne({ _id: strategyId });
};
