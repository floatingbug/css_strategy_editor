import catchAsync from '../../../utils/catchAsync.js';
import services from '../services/index.js';

export default catchAsync(async (req, res) => {
    const team = await services.addMember({
        teamId: String(req.params.teamId),
        userId: req.user!.id,
        identifier: String((req.body as { identifier: string }).identifier),
    });

    res.json(team);
});
