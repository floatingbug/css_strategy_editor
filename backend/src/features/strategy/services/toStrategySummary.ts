import type { StrategyDocument, StrategySummary } from '../types.js';

export default (document: StrategyDocument): StrategySummary => ({
    id: document._id,
    name: document.name,
    mapId: document.mapId,
    updatedAt: document.updatedAt.toISOString(),
    version: document.version,
});
