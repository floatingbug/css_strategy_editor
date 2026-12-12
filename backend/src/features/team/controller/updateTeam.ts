import catchAsync from '../../../utils/catchAsync.js';
import services from '../services/index.js';
import type { TeamUpdateInput } from '../types.js';

export default catchAsync(async (req, res) => {
    const team = await services.updateTeam({
        teamId: String(req.params.teamId),
        userId: req.user!.id,
        input: req.body as TeamUpdateInput,
    });

    res.json(team);
});
