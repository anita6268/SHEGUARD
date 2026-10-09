import { Router } from 'express';
import { listResources, createResource, updateResource, deleteResource } from '../controllers/resourceController.js';
import { protect } from '../middleware/authMiddleware.js';
import { validate } from '../middleware/validateMiddleware.js';
import { resourceSchema } from '../validators/index.js';

const router = Router();

router.get('/', listResources);
router.post('/', protect, validate(resourceSchema), createResource);
router.put('/:id', protect, updateResource);
router.delete('/:id', protect, deleteResource);

export default router;
