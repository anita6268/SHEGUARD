import SafetyJourney from '../models/SafetyJourney.js';
import { triggerSOS } from './checkInService.js';
import { addEvent } from './eventService.js';
import { notifyJourneyUpdate, notifyGuardians } from '../sockets/socketHandler.js';
import { sendNotification } from './notification.service.js';
import User from '../models/User.js';
import { addAuditEvent } from '../utils/auditLog.js';
import { ESCALATION_TIMEOUT_MIN, GRACE_PERIOD_MIN } from '../config/env.js';

// Grace period and escalation timeout are now configurable via env.js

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
    journey.attentionNeededAt = now;
    journey.escalating = false;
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

  // ---------------------------------------------------------------------------
  // Phase 3: Auto-escalate unattended ATTENTION_NEEDED journeys to EMERGENCY.
  // Only journeys that have remained in ATTENTION_NEEDED past the escalation
  // timeout are eligible. Resolved, completed, cancelled, or already-escalated
  // journeys are excluded by the query.
  // ---------------------------------------------------------------------------
  const escalationThreshold = new Date(now.getTime() - ESCALATION_TIMEOUT_MIN * 60 * 1000);
  const autoEscalationCandidates = await SafetyJourney.find({
    status: 'ATTENTION_NEEDED',
    emergency: null,
    escalating: false,
    attentionNeededAt: { $ne: null, $lte: escalationThreshold },
  }).populate('guardians');

  for (const journey of autoEscalationCandidates) {
    // Atomically claim this journey so concurrent cron runs / ticks cannot
    // both attempt to escalate it. findOneAndUpdate with escalating: false
    // in the filter guarantees only one claim succeeds.
    const claimed = await SafetyJourney.findOneAndUpdate(
      { _id: journey._id, status: 'ATTENTION_NEEDED', emergency: null, escalating: false },
      { $set: { escalating: true } },
      { new: true }
    );
    if (!claimed) continue; // Another process already claimed this journey

    try {
      // Reload fresh from the DB to catch any state change (e.g. user checked in
      // between the initial query and this point) that would invalidate escalation.
      const fresh = await SafetyJourney.findById(journey._id).populate('guardians');
      if (!fresh || fresh.status !== 'ATTENTION_NEEDED' || fresh.emergency) {
        // Only release if this worker still owns the claim (escalating: true).
        // This prevents a stale worker from clearing a newer state change.
        await SafetyJourney.updateOne(
          { _id: journey._id, escalating: true },
          { $set: { escalating: false } }
        );
        continue;
      }

      // Reuse the existing SOS path: creates a genuine Emergency record and
      // dispatches guardian notifications (SMS/email/push via sendNotification).
      const { emergency, duplicate } = await triggerSOS(fresh, fresh.user, fresh.lastLocation);

      if (duplicate) continue;

      await addEvent(journey, journey.user, 'auto_escalation', 'Auto-escalated to emergency after missed check-in', { emergencyId: emergency._id });
      await addAuditEvent({
        action: 'auto_escalation',
        resource: 'journey',
        resourceId: journey._id,
        userId: journey.user,
        meta: { status: 'EMERGENCY', emergencyId: emergency._id },
      });
    } catch (err) {
      console.error('[escalation] auto-escalation failed:', err.message);
      // Release the claim only if the journey is still in a pre-escalation
      // state (ATTENTION_NEEDED, no emergency, still claimed by us). This
      // prevents overwriting a legitimate EMERGENCY transition that
      // triggerSOS may have already written before throwing.
      await SafetyJourney.updateOne(
        { _id: journey._id, escalating: true, status: 'ATTENTION_NEEDED', emergency: null },
        { $set: { escalating: false } }
      );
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
