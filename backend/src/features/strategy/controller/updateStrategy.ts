import catchAsync from '../../../utils/catchAsync.js';
import services from '../services/index.js';
import type { StrategyUpdateInput } from '../types.js';

export default catchAsync(async (req, res) => {
    const strategy = await services.updateStrategy({
        strategyId: String(req.params.strategyId),
        userId: req.user!.id,
        input: req.body as StrategyUpdateInput,
    });

    res.json(strategy);
});
