import catchAsync from '../../../utils/catchAsync.js';
import notifyStrategyUpdated from '../realtime/notifyStrategyUpdated.js';
import services from '../services/index.js';
import type { StrategyUpdateInput } from '../types.js';

export default catchAsync(async (req, res) => {
    const strategyId = String(req.params.strategyId);
    const strategy = await services.updateStrategy({
        strategyId,
        userId: req.user!.id,
        input: req.body as StrategyUpdateInput,
    });

    notifyStrategyUpdated(strategyId);
    res.json(strategy);
});
