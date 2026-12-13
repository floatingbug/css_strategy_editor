import express from 'express';
import authUser from '../../middlewares/authUser.js';
import { openApiMiddleware } from '../../middlewares/openapi.js';
import controller from './controller/index.js';

const router = express.Router();

router.get('/', authUser, ...openApiMiddleware, controller.listStrategies);
router.post('/', authUser, ...openApiMiddleware, controller.createStrategy);
router.get('/:strategyId', authUser, ...openApiMiddleware, controller.getStrategy);
router.put('/:strategyId', authUser, ...openApiMiddleware, controller.updateStrategy);
router.delete('/:strategyId', authUser, ...openApiMiddleware, controller.deleteStrategy);
router.patch(
    '/:strategyId/steps/:stepId',
    authUser,
    ...openApiMiddleware,
    controller.updateStep
);
router.patch(
    '/:strategyId/players/:playerId',
    authUser,
    ...openApiMiddleware,
    controller.updatePlayerColor
);
router.patch(
    '/:strategyId/steps/:stepId/players/:playerId',
    authUser,
    ...openApiMiddleware,
    controller.updatePlayerPosition
);
router.patch(
    '/:strategyId/steps/:stepId/bots/:botId',
    authUser,
    ...openApiMiddleware,
    controller.updateBotPosition
);

export default router;
