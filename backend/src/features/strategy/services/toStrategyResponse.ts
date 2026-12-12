import type { StrategyDocument, StrategyResponse } from '../types.js';

export default (document: StrategyDocument): StrategyResponse => ({
    id: document._id,
    name: document.name,
    mapId: document.mapId,
    team: document.team,
    bots: document.bots,
    steps: document.steps,
    createdAt: document.createdAt.toISOString(),
    updatedAt: document.updatedAt.toISOString(),
    version: document.version,
});
