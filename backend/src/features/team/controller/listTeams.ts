import catchAsync from '../../../utils/catchAsync.js';
import services from '../services/index.js';

export default catchAsync(async (req, res) => {
    const teams = await services.listTeams({ userId: req.user!.id });

    res.json(teams);
});
