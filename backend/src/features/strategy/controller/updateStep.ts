import catchAsync from '../../../utils/catchAsync.js';
import notifyStrategyUpdated from '../realtime/notifyStrategyUpdated.js';
import services from '../services/index.js';
import type { StrategyStepUpdateInput } from '../types.js';

export default catchAsync(async (req, res) => {
    const strategyId = String(req.params.strategyId);
    const strategy = await services.updateStep({
        strategyId,
        userId: req.user!.id,
        stepId: String(req.params.stepId),
        input: req.body as StrategyStepUpdateInput,
    });

    notifyStrategyUpdated(strategyId);
    res.json(strategy);
});
