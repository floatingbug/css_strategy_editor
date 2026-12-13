import catchAsync from '../../../utils/catchAsync.js';
import notifyStrategyUpdated from '../realtime/notifyStrategyUpdated.js';
import services from '../services/index.js';

export default catchAsync(async (req, res) => {
    const strategyId = String(req.params.strategyId);
    const strategy = await services.duplicateStep({
        strategyId,
        userId: req.user!.id,
        stepId: String(req.params.stepId),
    });

    notifyStrategyUpdated(strategyId);
    res.status(201).json(strategy);
});
