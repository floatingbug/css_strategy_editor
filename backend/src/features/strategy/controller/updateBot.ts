import catchAsync from '../../../utils/catchAsync.js';
import notifyStrategyUpdated from '../realtime/notifyStrategyUpdated.js';
import services from '../services/index.js';
import type { StrategyBotUpdateInput } from '../types.js';

export default catchAsync(async (req, res) => {
    const strategyId = String(req.params.strategyId);
    const strategy = await services.updateBot({
        strategyId,
        userId: req.user!.id,
        botId: String(req.params.botId),
        input: req.body as StrategyBotUpdateInput,
    });

    notifyStrategyUpdated(strategyId);
    res.json(strategy);
});
