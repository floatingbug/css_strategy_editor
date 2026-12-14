import catchAsync from '../../../utils/catchAsync.js';
import services from '../services/index.js';

export default catchAsync(async (_req, res) => {
    res.json(services.getCatalog());
});
