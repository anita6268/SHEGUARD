import SafetyJourney from '../models/SafetyJourney.js';
import { addEvent } from './eventService.js';
import { notifyJourneyUpdate, notifyGuardians } from '../sockets/socketHandler.js';
import { sendNotification } from './notification.service.js';
import User from '../models/User.js';
import { addAuditEvent } from '../utils/auditLog.js';

const GRACE_PERIOD_MIN = 5;

export async function checkDueJourneys() {
  const now = new Date();
  const journeys = await SafetyJourney.find({
    status: { $in: ['ACTIVE', 'CHECK_IN_REQUIRED'] },
    nextCheckIn: { $ne: null, $lte: now },
  }).populate('guardians');

  for (const journey of journeys) {
    if (journey.status === 'ACTIVE') {
      journey.status = 'CHECK_IN_REQUIRED';
      journey.gracePeriodEnd = new Date(now.getTime() + GRACE_PERIOD_MIN * 60 * 1000);
      await journey.save();
      await addEvent(journey, journey.user, 'checkin_required', 'Check-in is now due', { nextCheckIn: journey.nextCheckIn });
      await addEvent(journey, journey.user, 'grace_period_started', `Grace period ends in ${GRACE_PERIOD_MIN} minutes`, { gracePeriodEnd: journey.gracePeriodEnd });
      notifyJourneyUpdate(journey);
      notifyGuardians(journey, {
        type: 'journey:updated',
        payload: { journeyId: journey._id, status: 'CHECK_IN_REQUIRED', message: 'Check-in due for user' },
      });
    }
  }

  const attentionCandidates = await SafetyJourney.find({
    status: 'CHECK_IN_REQUIRED',
    gracePeriodEnd: { $ne: null, $lte: now },
  }).populate('guardians');

  for (const journey of attentionCandidates) {
    journey.status = 'ATTENTION_NEEDED';
    journey.gracePeriodEnd = null;
    await journey.save();
    await addEvent(journey, journey.user, 'checkin_missed', 'Check-in was missed');
    await addEvent(journey, journey.user, 'attention_needed', 'Attention needed - check-in missed');
    await addEvent(journey, journey.user, 'guardian_notified', 'Guardians notified of missed check-in');
    notifyJourneyUpdate(journey);
    notifyGuardians(journey, {
      type: 'journey:attention',
      payload: { journeyId: journey._id, status: 'ATTENTION_NEEDED', message: 'Check-in missed - attention needed' },
    });

    await addAuditEvent({
      action: 'checkin_missed',
      resource: 'journey',
      resourceId: journey._id,
      userId: journey.user,
      meta: { status: 'ATTENTION_NEEDED' },
    });

    // External notification for missed check-in
    try {
      const userObj = await User.findById(journey.user);
      await sendNotification({
        userId: journey.user,
        journeyId: journey._id,
        type: 'missed_checkin',
        title: 'SHEGUARD — Missed Check-in',
        message: `${userObj?.name || 'A SHEGUARD user'} missed a safety check-in. Please check on them.`,
      });
    } catch (notifErr) {
      console.error('[escalation] notification failed:', notifErr.message);
    }
  }

  return { due: journeys.length, attention: attentionCandidates.length };
}

export function startEscalationCron() {
  setInterval(async () => {
    try {
      const result = await checkDueJourneys();
      if (result.due || result.attention) {
        console.log(`[escalation] due:${result.due} attention:${result.attention}`);
      }
    } catch (err) {
      console.error('[escalation] error:', err.message);
    }
  }, 30 * 1000);
}
