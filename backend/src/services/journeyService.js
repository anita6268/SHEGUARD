import SafetyJourney from '../models/SafetyJourney.js';
import Emergency from '../models/Emergency.js';
import { addEvent } from './eventService.js';
import { notifyJourneyUpdate, notifyGuardians } from '../sockets/socketHandler.js';

export const VALID_TRANSITIONS = {
  CREATED: ['ACTIVE', 'CANCELLED'],
  ACTIVE: ['CHECK_IN_REQUIRED', 'EMERGENCY', 'COMPLETED', 'CANCELLED'],
  CHECK_IN_REQUIRED: ['ACTIVE', 'ATTENTION_NEEDED', 'EMERGENCY', 'CANCELLED'],
  ATTENTION_NEEDED: ['ACTIVE', 'EMERGENCY', 'CANCELLED'],
  EMERGENCY: ['RESOLVED', 'CANCELLED'],
  RESOLVED: ['ACTIVE', 'COMPLETED', 'CANCELLED'],
  COMPLETED: [],
  CANCELLED: [],
};

export function canTransition(from, to) {
  return VALID_TRANSITIONS[from]?.includes(to) ?? false;
}

export async function transitionJourney(journey, to, ioMeta = {}) {
  const from = journey.status;
  if (from === to) return journey;
  if (!canTransition(from, to)) {
    const err = new Error(`Invalid transition: ${from} → ${to}`);
    err.statusCode = 400;
    throw err;
  }
  journey.status = to;
  if (to === 'ACTIVE' && !journey.startedAt) journey.startedAt = new Date();
  if (to === 'COMPLETED') journey.completedAt = new Date();
  if (to === 'CANCELLED') journey.cancelledAt = new Date();
  await journey.save();

  await addEvent(journey, journey.user, ioMeta.eventType || 'journey_updated', ioMeta.message || `${from} → ${to}`);

  notifyJourneyUpdate(journey);
  return journey;
}

export async function startJourney(journeyId, userId) {
  const journey = await SafetyJourney.findOne({ _id: journeyId, user: userId });
  if (!journey) throw Object.assign(new Error('Journey not found'), { statusCode: 404 });
  if (journey.status !== 'CREATED') {
    throw Object.assign(new Error('Only CREATED journeys can be started'), { statusCode: 400 });
  }
  journey.status = 'ACTIVE';
  journey.startedAt = new Date();
  journey.nextCheckIn = new Date(Date.now() + journey.checkInIntervalMin * 60 * 1000);
  await journey.save();
  await addEvent(journey, userId, 'journey_started', 'Journey started');
  notifyJourneyUpdate(journey);
  notifyGuardians(journey, {
    type: 'journey:started',
    payload: { journeyId: journey._id, name: journey.name, status: journey.status },
  });
  return journey;
}

export async function completeJourney(journeyId, userId) {
  const journey = await SafetyJourney.findOne({ _id: journeyId, user: userId });
  if (!journey) throw Object.assign(new Error('Journey not found'), { statusCode: 404 });
  if (!['ACTIVE', 'ATTENTION_NEEDED', 'RESOLVED'].includes(journey.status)) {
    throw Object.assign(new Error('Journey cannot be completed from current state'), { statusCode: 400 });
  }
  journey.status = 'COMPLETED';
  journey.completedAt = new Date();
  journey.nextCheckIn = null;
  await journey.save();
  await addEvent(journey, userId, 'journey_completed', 'Journey completed - destination reached');
  notifyJourneyUpdate(journey);
  notifyGuardians(journey, {
    type: 'journey:completed',
    payload: { journeyId: journey._id, status: 'COMPLETED' },
  });
  return journey;
}

export async function cancelJourney(journeyId, userId) {
  const journey = await SafetyJourney.findOne({ _id: journeyId, user: userId });
  if (!journey) throw Object.assign(new Error('Journey not found'), { statusCode: 404 });
  if (['COMPLETED', 'CANCELLED'].includes(journey.status)) {
    throw Object.assign(new Error('Journey already finished'), { statusCode: 400 });
  }
  journey.status = 'CANCELLED';
  journey.cancelledAt = new Date();
  journey.nextCheckIn = null;
  await journey.save();
  await addEvent(journey, userId, 'journey_cancelled', 'Journey cancelled');
  notifyJourneyUpdate(journey);
  notifyGuardians(journey, {
    type: 'journey:updated',
    payload: { journeyId: journey._id, status: 'CANCELLED' },
  });
  return journey;
}

export async function resolveJourney(journeyId, userId) {
  const journey = await SafetyJourney.findOne({ _id: journeyId, user: userId });
  if (!journey) throw Object.assign(new Error('Journey not found'), { statusCode: 404 });
  if (journey.status !== 'EMERGENCY') {
    throw Object.assign(new Error('Only EMERGENCY journeys can be resolved'), { statusCode: 400 });
  }
  journey.status = 'RESOLVED';
  journey.nextCheckIn = null;
  journey.gracePeriodEnd = null;
  journey.resolvedAt = new Date();
  await journey.save();
  if (journey.emergency) {
    await Emergency.findByIdAndUpdate(journey.emergency, {
      status: 'RESOLVED',
      resolvedAt: new Date(),
      $push: { timeline: { event: 'emergency_resolved', message: 'Emergency resolved by user' } },
    });
  }
  await addEvent(journey, userId, 'emergency_resolved', 'Emergency resolved');
  notifyJourneyUpdate(journey);
  notifyGuardians(journey, {
    type: 'journey:resolved',
    payload: { journeyId: journey._id, status: 'RESOLVED' },
  });
  return journey;
}
