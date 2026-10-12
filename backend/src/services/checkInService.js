import SafetyJourney from '../models/SafetyJourney.js';
import CheckIn from '../models/CheckIn.js';
import Emergency from '../models/Emergency.js';
import { addEvent } from './eventService.js';
import { notifyJourneyUpdate, notifyGuardians } from '../sockets/socketHandler.js';
import { sendNotification, buildSosSmsBody } from './notification.service.js';
import User from '../models/User.js';
import { addAuditEvent } from '../utils/auditLog.js';

export async function processCheckIn(journeyId, userId, status, location, note = '') {
  const journey = await SafetyJourney.findOne({ _id: journeyId, user: userId });
  if (!journey) throw Object.assign(new Error('Journey not found'), { statusCode: 404 });
  if (['COMPLETED', 'CANCELLED'].includes(journey.status)) {
    throw Object.assign(new Error('Journey is not active'), { statusCode: 400 });
  }

  const checkIn = await CheckIn.create({
    journey: journey._id,
    user: userId,
    status,
    location,
    note,
  });

  if (status === 'safe') {
    journey.lastCheckIn = new Date();
    journey.nextCheckIn = new Date(Date.now() + journey.checkInIntervalMin * 60 * 1000);
    journey.gracePeriodEnd = null;
    if (['CHECK_IN_REQUIRED', 'ATTENTION_NEEDED'].includes(journey.status)) {
      journey.status = 'ACTIVE';
    }
    await journey.save();
    await addEvent(journey, userId, 'checkin_completed', 'User checked in: I am safe', { location });
    notifyJourneyUpdate(journey);
    notifyGuardians(journey, {
      type: 'journey:checkin',
      payload: { journeyId: journey._id, message: 'User checked in safely', status: 'safe' },
    });
    return { journey, checkIn };
  }

  if (status === 'help') {
    journey.status = 'ATTENTION_NEEDED';
    journey.gracePeriodEnd = null;
    await journey.save();
    await addEvent(journey, userId, 'help_requested', 'User requested help', { location });
    notifyJourneyUpdate(journey);
    notifyGuardians(journey, {
      type: 'journey:attention',
      payload: { journeyId: journey._id, message: 'User requested help - attention needed', status: 'ATTENTION_NEEDED' },
    });
    return { journey, checkIn };
  }

  if (status === 'sos') {
    return triggerSOS(journey, userId, location);
  }

  return { journey, checkIn };
}

export async function triggerSOS(journey, userId, location = null) {
  if (!journey) {
    journey = await SafetyJourney.findOne({ user: userId, status: { $in: ['ACTIVE', 'CHECK_IN_REQUIRED', 'ATTENTION_NEEDED'] } }).sort({ createdAt: -1 });
  }
  if (!journey) throw Object.assign(new Error('No active journey to attach SOS'), { statusCode: 400 });

  // Idempotency: if an emergency already exists and is ACTIVE for this journey, do not create a duplicate
  if (journey.emergency) {
    const existingEmergency = await Emergency.findById(journey.emergency);
    if (existingEmergency && existingEmergency.status === 'ACTIVE') {
      return { journey, emergency: existingEmergency, duplicate: true };
    }
  }

  const emergency = await Emergency.create({
    journey: journey._id,
    user: userId,
    status: 'ACTIVE',
    location,
    timeline: [{ event: 'sos_activated', message: 'SOS activated by user' }],
  });

  journey.status = 'EMERGENCY';
  journey.emergency = emergency._id;
  await journey.save();

  await CheckIn.create({
    journey: journey._id,
    user: userId,
    status: 'sos',
    location,
  });

  await addEvent(journey, userId, 'sos_activated', 'SOS activated - emergency created', { emergencyId: emergency._id, location });

  await addAuditEvent({
    action: 'sos_activated',
    resource: 'emergency',
    resourceId: emergency._id,
    userId,
    meta: { journeyId: journey._id, location },
  });

  notifyJourneyUpdate(journey);
  notifyGuardians(journey, {
    type: 'journey:emergency',
    payload: {
      journeyId: journey._id,
      emergencyId: emergency._id,
      message: 'SOS ACTIVATED - Emergency alert',
      status: 'EMERGENCY',
      location,
    },
  });

  // External notifications (SMS, email, push) via provider adapters
  const userObj = await User.findById(userId);
  const smsBody = buildSosSmsBody(userObj, journey);

  try {
    await sendNotification({
      userId,
      journeyId: journey._id,
      type: 'sos',
      title: 'SHEGUARD Emergency Alert',
      message: smsBody,
      location,
      emergencyId: emergency._id,
    });
  } catch (notifErr) {
    console.error('[sos] notification dispatch failed:', notifErr.message);
  }

  return { journey, emergency };
}

export async function resolveEmergency(journeyId, userId) {
  const journey = await SafetyJourney.findOne({ _id: journeyId, user: userId });
  if (!journey) throw Object.assign(new Error('Journey not found'), { statusCode: 404 });
  if (!journey.emergency) {
    throw Object.assign(new Error('No active emergency'), { statusCode: 400 });
  }
  // Only resolve the emergency record — does NOT change the journey status.
  // The emergency management API is used by external systems (e.g. /emergency/resolve/:journeyId)
  // that should only clear the SOS emergency, not automatically end the journey.
  // For user-initiated full journey resolution, use resolveJourney() via /journeys/:id/resolve.
  const emergency = await Emergency.findByIdAndUpdate(
    journey.emergency,
    {
      status: 'RESOLVED',
      resolvedAt: new Date(),
      $push: { timeline: { event: 'emergency_resolved', message: 'Emergency resolved by user' } },
    },
    { new: true }
  );

  await addAuditEvent({
    action: 'emergency_resolved',
    resource: 'emergency',
    resourceId: journey.emergency,
    userId,
    meta: { journeyId: journey._id },
  });

  try {
    const userObj = await User.findById(userId);
    await sendNotification({
      userId,
      journeyId: journey._id,
      type: 'sos_resolved',
      title: 'SHEGUARD Emergency Resolved',
      message: `${userObj?.name || 'A SHEGUARD user'} has resolved the SOS emergency. All clear.`,
      emergencyId: journey.emergency,
    });
  } catch (notifErr) {
    console.error('[sos] resolve notification failed:', notifErr.message);
  }

  await addEvent(journey, userId, 'emergency_resolved', 'Emergency resolved');
  notifyGuardians(journey, {
    type: 'journey:emergency_resolved',
    payload: { journeyId: journey._id, emergencyResolved: true },
  });
  return journey;
}
