import { Router } from 'express';
import { guardianOverview, guardianJourneyDetail } from '../controllers/guardianDashboardController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = Router();
router.use(protect);

router.get('/', guardianOverview);
router.get('/:id', guardianJourneyDetail);

export default router;
