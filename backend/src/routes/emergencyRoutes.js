import { Router } from 'express';
import { triggerSOS, resolveEmergency } from '../services/checkInService.js';
import SafetyJourney from '../models/SafetyJourney.js';
import { protect } from '../middleware/authMiddleware.js';

const router = Router();
router.use(protect);

router.post('/sos', async (req, res, next) => {
  try {
    const { journeyId, location } = req.body;
    let journey = null;
    if (journeyId) {
      journey = await SafetyJourney.findOne({ _id: journeyId, user: req.user._id });
    }
    if (!journey) {
      journey = await SafetyJourney.findOne({
        user: req.user._id,
        status: { $in: ['ACTIVE', 'CHECK_IN_REQUIRED', 'ATTENTION_NEEDED', 'CREATED'] },
      }).sort({ createdAt: -1 });
    }
    if (!journey) {
      return res.status(400).json({ message: 'No active journey found. Start a journey before SOS.' });
    }
    const result = await triggerSOS(journey, req.user._id, location);
    res.json(result);
  } catch (err) {
    next(err);
  }
});

router.post('/resolve/:journeyId', async (req, res, next) => {
  try {
    const journey = await resolveEmergency(req.params.journeyId, req.user._id);
    res.json(journey);
  } catch (err) {
    next(err);
  }
});

export default router;
