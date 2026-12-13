import type { StrategyDocument, StrategyResponse } from '../types.js';
import { normalizePlayerColor } from './playerColor.js';

export default (document: StrategyDocument): StrategyResponse => ({
    id: document._id,
    name: document.name,
    mapId: document.mapId,
    team: {
        ...document.team,
        players: document.team.players.map((player) => ({
            ...player,
            color: normalizePlayerColor(player.color),
            utilities: player.utilities ?? [],
        })),
    },
    bots: document.bots,
    steps: document.steps.map((step) => ({
        ...step,
        utilities: step.utilities ?? [],
    })),
    createdAt: document.createdAt.toISOString(),
    updatedAt: document.updatedAt.toISOString(),
    version: document.version,
});
