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
router.post(
    '/:strategyId/steps',
    authUser,
    ...openApiMiddleware,
    controller.createStep
);
router.patch(
    '/:strategyId/steps/:stepId',
    authUser,
    ...openApiMiddleware,
    controller.updateStep
);
router.delete(
    '/:strategyId/steps/:stepId',
    authUser,
    ...openApiMiddleware,
    controller.deleteStep
);
router.post(
    '/:strategyId/steps/:stepId/duplicate',
    authUser,
    ...openApiMiddleware,
    controller.duplicateStep
);
router.patch(
    '/:strategyId/players/:playerId',
    authUser,
    ...openApiMiddleware,
    controller.updatePlayer
);
router.patch(
    '/:strategyId/steps/:stepId/players/:playerId',
    authUser,
    ...openApiMiddleware,
    controller.updatePlayerPosition
);
router.post(
    '/:strategyId/steps/:stepId/players/:playerId/purchases',
    authUser,
    ...openApiMiddleware,
    controller.purchaseEquipment
);
router.post(
    '/:strategyId/bots',
    authUser,
    ...openApiMiddleware,
    controller.createBot
);
router.patch(
    '/:strategyId/bots/:botId',
    authUser,
    ...openApiMiddleware,
    controller.updateBot
);
router.delete(
    '/:strategyId/bots/:botId',
    authUser,
    ...openApiMiddleware,
    controller.deleteBot
);
router.patch(
    '/:strategyId/steps/:stepId/bots/:botId',
    authUser,
    ...openApiMiddleware,
    controller.updateBotPosition
);

export default router;
