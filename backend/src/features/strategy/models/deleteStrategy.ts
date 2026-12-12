import { getDb } from '../../../db/mongo.js';
import type { StrategyDocument } from '../types.js';

export default async ({ strategyId }: { strategyId: string }) => {
    return getDb().collection<StrategyDocument>('strategies').deleteOne({ _id: strategyId });
};
