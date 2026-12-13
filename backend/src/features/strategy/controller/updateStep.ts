import catchAsync from '../../../utils/catchAsync.js';
import services from '../services/index.js';
import type { StrategyStepUpdateInput } from '../types.js';

export default catchAsync(async (req, res) => {
    const strategy = await services.updateStep({
        strategyId: String(req.params.strategyId),
        userId: req.user!.id,
        stepId: String(req.params.stepId),
        input: req.body as StrategyStepUpdateInput,
    });

    res.json(strategy);
});
