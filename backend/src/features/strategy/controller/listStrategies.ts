import catchAsync from '../../../utils/catchAsync.js';
import services from '../services/index.js';

export default catchAsync(async (req, res) => {
    const strategies = await services.listStrategies({
        userId: req.user!.id,
    });

    res.json(strategies);
});
