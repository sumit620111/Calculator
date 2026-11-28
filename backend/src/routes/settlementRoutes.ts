import { Router } from 'express';
import * as controller from '../controllers/settlementController';
import { asyncHandler } from '../middleware/asyncHandler';
import { validateObjectId } from '../middleware/validateObjectId';
import { authenticate } from '../middleware/authenticate';

const router = Router();
router.use(authenticate);
router.post('/', asyncHandler(controller.create));
router.get('/', asyncHandler(controller.list));
router.patch('/:id', validateObjectId, asyncHandler(controller.update));
export default router;
