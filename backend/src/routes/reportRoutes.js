import { Router } from 'express';
import { listReports, createReport, getReport, deleteReport } from '../controllers/reportController.js';
import { protect } from '../middleware/authMiddleware.js';
import { validate } from '../middleware/validateMiddleware.js';
import { reportSchema } from '../validators/index.js';

const router = Router();

router.get('/', listReports);
router.get('/:id', getReport);
router.post('/', protect, validate(reportSchema), createReport);
router.delete('/:id', protect, deleteReport);

export default router;
