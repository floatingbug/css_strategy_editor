import catchAsync from '../../../utils/catchAsync.js';
import services from '../services/index.js';
import type { StrategyCreateInput } from '../types.js';

export default catchAsync(async (req, res) => {
    const strategy = await services.createStrategy({
        userId: req.user!.id,
        input: req.body as StrategyCreateInput,
    });

    res.status(201).json(strategy);
});
