import { Router } from 'express';
import * as controller from '../controllers/authController';
import { asyncHandler } from '../middleware/asyncHandler';
import { authenticate } from '../middleware/authenticate';

const router = Router();
router.post('/signup', asyncHandler(controller.signup));
router.post('/login', asyncHandler(controller.login));
router.get('/me', authenticate, asyncHandler(controller.currentUser));
export default router;
