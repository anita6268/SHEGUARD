import SafetyJourney from '../models/SafetyJourney.js';
import LocationLog from '../models/LocationLog.js';
import { addEvent } from './eventService.js';
import { notifyJourneyUpdate, notifyGuardians } from '../sockets/socketHandler.js';

export async function updateLocation(journeyId, userId, { lat, lng, accuracy }) {
  const journey = await SafetyJourney.findOne({ _id: journeyId, user: userId });
  if (!journey) throw Object.assign(new Error('Journey not found'), { statusCode: 404 });

  await LocationLog.create({ journey: journeyId, user: userId, lat, lng, accuracy });

  journey.lastLocation = { lat, lng, accuracy, updatedAt: new Date() };
  await journey.save();

  await addEvent(journey, userId, 'location_updated', 'Location updated', { lat, lng });
  notifyJourneyUpdate(journey, 'location:updated');
  notifyGuardians(journey, {
    type: 'location:updated',
    payload: { journeyId: journey._id, lat, lng, accuracy },
  });
  return journey.lastLocation;
}

export async function getJourneyLocationHistory(journeyId, userId) {
  const journey = await SafetyJourney.findOne({ _id: journeyId, user: userId }).select('_id');
  if (!journey) throw Object.assign(new Error('Journey not found'), { statusCode: 404 });
  return LocationLog.find({ journey: journeyId }).sort({ createdAt: 1 }).limit(500);
}
