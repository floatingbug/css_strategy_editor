import catchAsync from '../../../utils/catchAsync.js';
import services from '../services/index.js';

export default catchAsync(async (req, res) => {
    const strategy = await services.getStrategy({
        strategyId: String(req.params.strategyId),
        userId: req.user!.id,
    });

    res.json(strategy);
});
