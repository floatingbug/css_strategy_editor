import catchAsync from '../../../utils/catchAsync.js';
import services from '../services/index.js';

export default catchAsync(async (req, res) => {
    const team = await services.getTeam({
        teamId: String(req.params.teamId),
        userId: req.user!.id,
    });

    res.json(team);
});
