import catchAsync from '../../../utils/catchAsync.js';
import notifyStrategyUpdated from '../realtime/notifyStrategyUpdated.js';
import services from '../services/index.js';
import type { StrategyBotCreateInput } from '../types.js';

export default catchAsync(async (req, res) => {
    const strategyId = String(req.params.strategyId);
    const strategy = await services.createBot({
        strategyId,
        userId: req.user!.id,
        input: req.body as StrategyBotCreateInput,
    });

    notifyStrategyUpdated(strategyId);
    res.status(201).json(strategy);
});
