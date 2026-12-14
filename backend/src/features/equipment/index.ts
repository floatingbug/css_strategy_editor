import express from 'express';
import authUser from '../../middlewares/authUser.js';
import { openApiMiddleware } from '../../middlewares/openapi.js';
import controller from './controller/index.js';

const router = express.Router();

router.get('/catalog', authUser, ...openApiMiddleware, controller.getCatalog);

export default router;
