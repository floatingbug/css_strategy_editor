import catchAsync from '../../../utils/catchAsync.js';
import services from '../services/index.js';
import type { StrategyPlayerColorUpdateInput } from '../types.js';

export default catchAsync(async (req, res) => {
    const strategy = await services.updatePlayerColor({
        strategyId: String(req.params.strategyId),
        userId: req.user!.id,
        playerId: String(req.params.playerId),
        input: req.body as StrategyPlayerColorUpdateInput,
    });

    res.json(strategy);
});
