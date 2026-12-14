import catchAsync from '../../../utils/catchAsync.js';
import notifyStrategyUpdated from '../realtime/notifyStrategyUpdated.js';
import services from '../services/index.js';

export default catchAsync(async (req, res) => {
    const strategyId = String(req.params.strategyId);
    const strategy = await services.deleteBot({
        strategyId,
        userId: req.user!.id,
        botId: String(req.params.botId),
    });

    notifyStrategyUpdated(strategyId);
    res.json(strategy);
});
