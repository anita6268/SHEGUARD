/**
 * Notification Service
 *
 * Orchestrates SMS, email, push, and Socket.IO notifications.
 * Each provider is an adapter; if credentials are not configured the
 * service returns a "not_configured" status rather than pretending delivery
 * succeeded.
 */

import Notification from '../models/Notification.js';
import NotificationDelivery from '../models/NotificationDelivery.js';
import Guardian from '../models/Guardian.js';
import SafetyJourney from '../models/SafetyJourney.js';
import User from '../models/User.js';
import { sendSMS, isSMSConfigured, normalizePhone } from './notifications/providers/sms.provider.js';
import { sendSMSTextBee, isTextBeeConfigured } from './notifications/providers/textbee.provider.js';
import { sendEmail, isEmailConfigured } from './notifications/providers/email.provider.js';
import { CLIENT_URL } from '../config/env.js';
import { sendPushNotification, isPushConfigured } from './notifications/push.service.js';
import { getIOInstance } from './helpers/socketHelper.js';

// ---------------------------------------------------------------------------
// Message templates
// ---------------------------------------------------------------------------

export function buildSosSmsBody(user, journey) {
  const name = user?.name || 'SHEGUARD user';
  const dest = journey?.destination || 'their destination';
  const journeyName = journey?.name ? ` Journey: ${journey.name}.` : '';
  const baseUrl = (CLIENT_URL || '').split(',')[0]?.trim() || 'https://sheguard.app';
  const dashboardUrl = `${baseUrl}/guardian-dashboard`;
  return `SHEGUARD SOS Alert: ${name} has triggered an emergency.${journeyName} Destination: ${dest}.\n\nView real-time location and journey details: ${dashboardUrl}\n\nDo not reply. This is an automated safety alert.`;
}

export function buildSosEmailHtml(user, journey, emergencyId) {
  const name = user?.name || 'a SHEGUARD user';
  const dest = journey?.destination || 'unknown';
  const startedAt = journey?.startedAt ? new Date(journey.startedAt).toLocaleString() : 'N/A';
  return `
    <html><body style="font-family: sans-serif; color: #333;">
      <h2 style="color:#ef4444;">🚨 SHEGUARD Emergency Alert</h2>
      <p><strong>${name}</strong> has activated the SOS emergency alert.</p>
      <p><strong>Journey:</strong> ${journey?.name || 'N/A'}</p>
      <p><strong>Destination:</strong> ${dest}</p>
      <p><strong>Started at:</strong> ${startedAt}</p>
      <p>Please check the SHEGUARD Guardian Dashboard for real-time location and journey details.</p>
          <p style="color:#888; font-size:12px;">Stay safe. This is an automated message from SHEGUARD.</p>
    </body></html>
  `;
}

export function buildMissedCheckinEmailHtml(user, journey) {
  const name = user?.name || 'a SHEGUARD user';
  const dest = journey?.destination || 'unknown';
  const startedAt = journey?.startedAt ? new Date(journey.startedAt).toLocaleString() : 'N/A';
  const lastCheckIn = journey?.lastCheckIn ? new Date(journey.lastCheckIn).toLocaleString() : 'N/A';
  const baseUrl = (process.env.CLIENT_URL || '').split(',')[0]?.trim() || 'https://sheguard.app';
  const dashboardUrl = `${baseUrl}/guardian-dashboard`;
  return `
    <html><body style="font-family: sans-serif; color: #333;">
      <h2 style="color:#f59e0b;">⚠️ SHEGUARD Missed Check-in Alert</h2>
      <p><strong>${name}</strong> has missed a scheduled safety check-in.</p>
      <p><strong>Journey:</strong> ${journey?.name || 'N/A'}</p>
      <p><strong>Destination:</strong> ${dest}</p>
      <p><strong>Started at:</strong> ${startedAt}</p>
      <p><strong>Last check-in:</strong> ${lastCheckIn}</p>
      <p>Please check the SHEGUARD Guardian Dashboard for journey details and to stay updated.</p>
          <p style="color:#888; font-size:12px;">Stay safe. This is an automated message from SHEGUARD.</p>
    </body></html>
  `;
}


export function buildSosResolvedEmailHtml(user, journey) {
  const name = user?.name || 'a SHEGUARD user';
  const dest = journey?.destination || 'unknown';
  const baseUrl = (process.env.CLIENT_URL || '').split(',')[0]?.trim() || 'https://sheguard.app';
  const dashboardUrl = `${baseUrl}/guardian-dashboard`;
  return `
    <html><body style="font-family: sans-serif; color: #333;">
      <h2 style="color:#22c55e;">✅ SHEGUARD Emergency Resolved</h2>
      <p><strong>${name}</strong> has resolved the SOS emergency alert. All clear.</p>
      <p><strong>Journey:</strong> ${journey?.name || 'N/A'}</p>
      <p><strong>Destination:</strong> ${dest}</p>
      <p><strong>Dashboard:</strong> <a href="${dashboardUrl}">${dashboardUrl}</a></p>
          <p style="color:#888; font-size:12px;">Stay safe. This is an automated message from SHEGUARD.</p>
    </body></html>
  `;
}

// ---------------------------------------------------------------------------
// Recipient resolution
// ---------------------------------------------------------------------------

export async function resolveRecipients(journeyId, userId) {
  const journey = await SafetyJourney.findById(journeyId)
    .populate('guardians')
    .select('guardians user');

  if (!journey) return [];

  const recipients = [];
  const seen = new Set();

  for (const g of journey.guardians || []) {
    if (!g.active) continue;
    const phone = normalizePhone(g.phone);
    let email = g.email || '';
    let recipientId = g.linkedUser || g._id;
    const key = `${phone || ''}::${email || ''}`;

    if ((phone || email) && !seen.has(key)) {
      seen.add(key);
      recipients.push({ phone, email, guardianId: g._id, userId: recipientId });
    }
  }

    return recipients;
}

// ---------------------------------------------------------------------------
// Main notification send function
// ---------------------------------------------------------------------------

export async function sendNotification({
  userId,
  journeyId = null,
  type,
  title,
  message,
  location = null,
  emergencyId = null,
}) {
  const notification = await Notification.create({
    journey: journeyId,
    user: userId,
    type,
    title,
    message,
    channels: ['socket', 'sms', 'email', 'push'],
    status: 'queued',
    meta: { location, emergencyId },
  });

  // Socket.IO notification — always sent if io is available
  const io = getIOInstance();
  if (io) {
    io.to(`user:${userId}`).emit('notification', {
      notificationId: notification._id,
      type,
      title,
      message,
      channels: notification.channels,
      status: 'sent',
    });
    notification.status = 'sent';
  }

    await NotificationDelivery.create({
    notification: notification._id,
    channel: 'socket',
    status: io ? 'sent' : 'not_configured',
  });

  // Resolve recipients (guardians) — only for journey-related notifications
  let recipients = [];
  if (journeyId) {
    recipients = await resolveRecipients(journeyId, userId);
  }

  if (recipients.length === 0) {
    await notification.save();
    return notification;
  }

  const smsConfigured = isTextBeeConfigured() || isSMSConfigured();
  const textBeeConfigured = isTextBeeConfigured();
  const emailConfigured = isEmailConfigured();
  const pushConfigured = isPushConfigured();

  const userObj = await User.findById(userId);
  const journeyObj = journeyId ? await SafetyJourney.findById(journeyId) : null;

  for (const rec of recipients) {
    await _deliverToRecipient(notification._id, rec, userObj, journeyObj, emergencyId, message, title, type, {
      smsConfigured,
      textBeeConfigured,
      emailConfigured,
      pushConfigured,
    });
  }

    await _finalizeNotificationStatus(notification._id, notification);
  return notification;
}

// ---------------------------------------------------------------------------
// SMS provider selection with fallback — TextBee (primary) → Twilio (fallback)
// ---------------------------------------------------------------------------

/**
 * Attempt SMS delivery via TextBee first; fall back to Twilio if TextBee
 * fails and Twilio is configured.  Returns an object that includes the
 * `provider` field so the caller knows which adapter actually delivered.
 *
 * @param {{ to: string, body: string }} params
 * @returns {Promise<{status, provider, providerMessageId|null, providerStatus|null, error|null}>}
 */
async function sendSmsWithFallback({ to, body }) {
  if (isTextBeeConfigured()) {
    const textBeeResult = await sendSMSTextBee({ to, body });
    if (textBeeResult.status === 'sent' || textBeeResult.status === 'queued') {
      return { ...textBeeResult, provider: 'textbee' };
    }
    // TextBee configured but failed — try Twilio as fallback
    if (isSMSConfigured()) {
      const twilioResult = await sendSMS({ to, body });
      return { ...twilioResult, provider: 'twilio' };
    }
    // TextBee was configured but failed; Twilio is not available
    return { ...textBeeResult, provider: 'textbee' };
  }

  // TextBee not configured — use Twilio if available
  if (isSMSConfigured()) {
    const twilioResult = await sendSMS({ to, body });
    return { ...twilioResult, provider: 'twilio' };
  }

  // Neither provider configured
  return {
    status: 'not_configured',
    provider: 'twilio',
    providerMessageId: null,
    providerStatus: null,
    error: 'SMS provider not configured',
  };
}

// ---------------------------------------------------------------------------
// Per-recipient channel delivery
// ---------------------------------------------------------------------------

async function _deliverToRecipient(notificationId, rec, userObj, journeyObj, emergencyId, message, title, type, flags) {
  // SMS — TextBee (primary) with Twilio fallback
  if (rec.phone) {
    if (flags.smsConfigured) {
      const smsResult = await sendSmsWithFallback({ to: rec.phone, body: message });
      await NotificationDelivery.create({
        notification: notificationId,
        channel: 'sms',
        recipient: rec.phone,
        provider: smsResult.provider || 'twilio',
        status: smsResult.status,
        providerStatus: smsResult.providerStatus,
        providerMessageId: smsResult.providerMessageId,
        error: smsResult.error,
        sentAt: smsResult.status === 'sent' || smsResult.status === 'queued' ? new Date() : null,
      });
    } else {
      await NotificationDelivery.create({
        notification: notificationId,
        channel: 'sms',
        recipient: rec.phone,
        provider: 'twilio',
        status: 'not_configured',
        error: 'SMS provider not configured',
      });
    }
  }

  // Email
  if (rec.email) {
    if (flags.emailConfigured) {
      let emailHtml;
      if (type === 'missed_checkin') {
        emailHtml = buildMissedCheckinEmailHtml(userObj, journeyObj);
      } else if (type === 'sos_resolved') {
        emailHtml = buildSosResolvedEmailHtml(userObj, journeyObj);
      } else {
        emailHtml = buildSosEmailHtml(userObj, journeyObj, emergencyId);
      }
      const emailResult = await sendEmail({
        to: rec.email,
        subject: title,
        html: emailHtml,
        text: message,
      });
      await NotificationDelivery.create({
        notification: notificationId,
        channel: 'email',
        recipient: rec.email,
        provider: 'resend',
        status: emailResult.status,
        providerStatus: emailResult.providerStatus,
        providerMessageId: emailResult.providerMessageId,
        error: emailResult.error,
        sentAt: emailResult.status === 'sent' ? new Date() : null,
      });
    } else {
      await NotificationDelivery.create({
        notification: notificationId,
        channel: 'email',
        recipient: rec.email,
        provider: 'resend',
        status: 'not_configured',
        error: 'Email provider not configured',
      });
    }
  }

  // Push
  if (flags.pushConfigured && rec.userId) {
    const pushResult = await sendPushNotification({
      userId: rec.userId,
      title,
      body: message,
      data: { type, journeyId: journeyObj?._id?.toString(), emergencyId },
    });
    await NotificationDelivery.create({
      notification: notificationId,
      channel: 'push',
      recipient: 'user:' + rec.userId,
      provider: pushResult.provider || 'fcm',
      status: pushResult.status,
      providerStatus: pushResult.providerStatus,
      providerMessageId: pushResult.providerMessageId,
      error: pushResult.error,
      sentAt: pushResult.status === 'sent' ? new Date() : null,
    });
  }
}

// ---------------------------------------------------------------------------
// Finalize notification status based on delivery records
// ---------------------------------------------------------------------------

async function _finalizeNotificationStatus(notificationId, notification) {
  const deliveries = await NotificationDelivery.find({ notification: notificationId });
  if (deliveries.length > 0) {
    const allFailed = deliveries.every((d) => d.status === 'failed');
    const allNotConfigured = deliveries.every((d) => d.status === 'not_configured');
    const anySent = deliveries.some((d) => d.status === 'sent' || d.status === 'queued' || d.status === 'delivered');

    if (allNotConfigured) {
      notification.status = 'not_configured';
    } else if (allFailed) {
      notification.status = 'failed';
    } else if (anySent) {
      notification.status = notification.status === 'failed' ? 'failed' : 'sent';
    }
  }
  await notification.save();
}

// ---------------------------------------------------------------------------
// Query notifications
// ---------------------------------------------------------------------------

export async function getUserNotifications(userId, { limit = 50, status = null } = {}) {
  const filter = { user: userId };
  if (status) filter.status = status;
  return Notification.find(filter).sort({ createdAt: -1 }).limit(limit).lean();
}

// ---------------------------------------------------------------------------
// Webhook handlers — delivery status updates from external providers
// ---------------------------------------------------------------------------

export async function markDeliveryDelivered(providerMessageId, provider, extra = {}) {
  const update = { status: 'delivered', deliveredAt: new Date(), ...extra };
  const delivery = await NotificationDelivery.findOneAndUpdate(
    { providerMessageId, provider },
    update,
    { new: true }
  );
  if (delivery) {
    await Notification.findByIdAndUpdate(delivery.notification, { status: 'delivered' });
  }
  return delivery;
}

export async function markDeliveryFailed(providerMessageId, provider, errorMessage) {
  const delivery = await NotificationDelivery.findOneAndUpdate(
    { providerMessageId, provider },
    { status: 'failed', error: errorMessage },
    { new: true }
  );
  if (delivery) {
    const notification = await Notification.findById(delivery.notification);
    if (notification) {
      const allDeliveries = await NotificationDelivery.find({ notification: delivery.notification });
      const hasAnySuccess = allDeliveries.some((d) => d.status === 'sent' || d.status === 'queued' || d.status === 'delivered');
      if (!hasAnySuccess) {
        notification.status = 'failed';
      }
      await notification.save();
    }
  }
  return delivery;
}

export default { sendNotification, getUserNotifications, markDeliveryDelivered, markDeliveryFailed };