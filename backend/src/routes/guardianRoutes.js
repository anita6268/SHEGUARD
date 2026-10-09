import { Router } from 'express';
import { listGuardians, createGuardian, updateGuardian, deleteGuardian, setPrimary } from '../controllers/guardianController.js';
import { protect } from '../middleware/authMiddleware.js';
import { validate } from '../middleware/validateMiddleware.js';
import { guardianSchema } from '../validators/index.js';

const router = Router();
router.use(protect);

router.get('/', listGuardians);
router.post('/', validate(guardianSchema), createGuardian);
router.put('/:id', updateGuardian);
router.delete('/:id', deleteGuardian);
router.patch('/:id/primary', setPrimary);

export default router;
