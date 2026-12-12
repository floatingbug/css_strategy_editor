import express from 'express';
import authUser from '../../middlewares/authUser.js';
import { openApiMiddleware } from '../../middlewares/openapi.js';
import controller from './controller/index.js';

const router = express.Router();

router.get('/', authUser, ...openApiMiddleware, controller.listTeams);
router.post('/', authUser, ...openApiMiddleware, controller.createTeam);
router.get('/:teamId', authUser, ...openApiMiddleware, controller.getTeam);
router.patch('/:teamId', authUser, ...openApiMiddleware, controller.updateTeam);
router.delete('/:teamId', authUser, ...openApiMiddleware, controller.deleteTeam);
router.post('/:teamId/members', authUser, ...openApiMiddleware, controller.addMember);
router.delete('/:teamId/members/:userId', authUser, ...openApiMiddleware, controller.removeMember);

export default router;
