import catchAsync from '../../../utils/catchAsync.js';
import services from '../services/index.js';
import type { StrategyPosition } from '../types.js';

export default catchAsync(async (req, res) => {
    const body = req.body as { position: StrategyPosition; version: number };

    const strategy = await services.updatePlayerPosition({
        strategyId: String(req.params.strategyId),
        userId: req.user!.id,
        stepId: String(req.params.stepId),
        playerId: String(req.params.playerId),
        position: body.position,
        version: body.version,
    });

    res.json(strategy);
});
