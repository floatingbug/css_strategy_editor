import catchAsync from '../../../utils/catchAsync.js';
import services from '../services/index.js';
import type { TeamInput } from '../types.js';

export default catchAsync(async (req, res) => {
    const team = await services.createTeam({
        ownerId: req.user!.id,
        input: req.body as TeamInput,
    });

    res.status(201).json(team);
});
