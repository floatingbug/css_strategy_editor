import catchAsync from '../../../utils/catchAsync.js';
import notifyStrategyUpdated from '../realtime/notifyStrategyUpdated.js';
import services from '../services/index.js';
import type { PurchaseItemInput } from '../services/purchaseEquipment.js';

export default catchAsync(async (req, res) => {
    const strategyId = String(req.params.strategyId);
    const body = req.body as { items: PurchaseItemInput[] };

    const strategy = await services.purchaseEquipment({
        strategyId,
        userId: req.user!.id,
        stepId: String(req.params.stepId),
        playerId: String(req.params.playerId),
        items: body.items,
    });

    notifyStrategyUpdated(strategyId);
    res.json(strategy);
});
