import SafetyJourney from '../models/SafetyJourney.js';
import JourneyEvent from '../models/JourneyEvent.js';
import CheckIn from '../models/CheckIn.js';
import Guardian from '../models/Guardian.js';

export async function guardianOverview(req, res, next) {
  try {
    const guardianLinks = await Guardian.find({ linkedUser: req.user._id }).distinct('owner');
    const journeys = await SafetyJourney.find({
      user: { $in: guardianLinks },
      status: { $in: ['ACTIVE', 'CHECK_IN_REQUIRED', 'ATTENTION_NEEDED', 'EMERGENCY'] },
    })
      .populate('user', 'name email phone')
      .populate('guardians')
      .sort({ createdAt: -1 });

    const result = await Promise.all(
      journeys.map(async (j) => {
        const events = await JourneyEvent.find({ journey: j._id }).sort({ createdAt: -1 }).limit(5);
        const checkins = await CheckIn.find({ journey: j._id }).sort({ createdAt: -1 }).limit(3);
        return { ...j.toObject(), recentEvents: events, recentCheckIns: checkins };
      })
    );

    res.json({ journeys: result });
  } catch (err) {
    next(err);
  }
}

export async function guardianJourneyDetail(req, res, next) {
  try {
    const guardianLinks = await Guardian.find({ linkedUser: req.user._id }).distinct('owner');
    const journey = await SafetyJourney.findOne({
      _id: req.params.id,
      user: { $in: guardianLinks },
    })
      .populate('user', 'name email phone')
      .populate('guardians');
    if (!journey) return res.status(404).json({ message: 'Journey not found or not authorized' });
    const events = await JourneyEvent.find({ journey: journey._id }).sort({ createdAt: 1 });
    const checkins = await CheckIn.find({ journey: journey._id }).sort({ createdAt: -1 });
    res.json({ journey, events, checkins });
  } catch (err) {
    next(err);
  }
}
