import { Router } from 'express';
import { getMe, updateProfile, changePassword } from '../controllers/authController.js';
import { protect } from '../middleware/authMiddleware.js';
import { validate } from '../middleware/validateMiddleware.js';
import { updateProfileSchema, changePasswordSchema } from '../validators/userValidators.js';

const router = Router();

router.use(protect);
router.get('/me', getMe);
router.put('/me', validate(updateProfileSchema), updateProfile);
router.put('/me/password', validate(changePasswordSchema), changePassword);

export default router;
