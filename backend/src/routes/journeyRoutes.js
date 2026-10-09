import { Router } from 'express';
import {
  listJourneys, getJourney, createJourney, startJourneyCtrl, completeJourneyCtrl,
  cancelJourneyCtrl, resolveJourneyCtrl, checkInCtrl, resolveEmergencyCtrl,
  updateLocationCtrl, getEvents, getCheckIns, getLocationHistory, getTimeline, getHistory,
} from '../controllers/journeyController.js';
import { protect } from '../middleware/authMiddleware.js';
import { validate } from '../middleware/validateMiddleware.js';
import { journeySchema, checkInSchema, locationSchema } from '../validators/index.js';

const router = Router();
router.use(protect);

router.get('/', listJourneys);
router.get('/history', getHistory);
router.post('/', validate(journeySchema), createJourney);

router.get('/:id', getJourney);
router.post('/:id/start', startJourneyCtrl);
router.post('/:id/complete', completeJourneyCtrl);
router.post('/:id/cancel', cancelJourneyCtrl);
router.post('/:id/resolve', resolveJourneyCtrl);

router.post('/:id/checkins', validate(checkInSchema), checkInCtrl);
router.post('/:id/resolve-emergency', resolveEmergencyCtrl);
router.post('/:id/location', validate(locationSchema), updateLocationCtrl);

router.get('/:id/events', getEvents);
router.get('/:id/checkins', getCheckIns);
router.get('/:id/locations', getLocationHistory);
router.get('/:id/timeline', getTimeline);

export default router;
