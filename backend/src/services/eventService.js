import JourneyEvent from '../models/JourneyEvent.js';

export async function addEvent(journey, user, type, message = '', meta = {}) {
  return JourneyEvent.create({
    journey: journey._id || journey,
    user: user._id || user,
    type,
    message,
    meta,
  });
}
