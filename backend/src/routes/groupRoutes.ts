import { Router } from 'express';
import * as controller from '../controllers/groupController';
import { asyncHandler } from '../middleware/asyncHandler';
import { validateObjectId } from '../middleware/validateObjectId';
import { authenticate } from '../middleware/authenticate';

const router = Router();
router.use(authenticate);
router.post('/', asyncHandler(controller.create));
router.get('/', asyncHandler(controller.list));
router.get('/:id/balances', validateObjectId, asyncHandler(controller.balances));
router.get('/:id', validateObjectId, asyncHandler(controller.getById));
router.delete('/:id', validateObjectId, asyncHandler(controller.remove));
export default router;
