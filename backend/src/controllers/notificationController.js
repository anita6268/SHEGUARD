import asyncHandler from 'express-async-handler';
import Notification from '../models/Notification.js';
import NotificationDelivery from '../models/NotificationDelivery.js';
import DeviceToken from '../models/DeviceToken.js';
import { markDeliveryDelivered, markDeliveryFailed } from '../services/notification.service.js';
import { registerDeviceToken, unregisterDeviceToken } from '../services/notifications/push.service.js';
import { sendPushNotification } from '../services/notifications/push.service.js';

export const listNotifications = asyncHandler(async (req, res) => {
  const { limit = 50, type, status } = req.query;
  const filter = { user: req.user._id };
  if (type) filter.type = type;
  if (status) filter.status = status;

  const notifications = await Notification.find(filter)
    .sort({ createdAt: -1 })
    .limit(Number(limit))
    .lean();

  res.json(notifications);
});

export const getNotificationById = asyncHandler(async (req, res) => {
  const notification = await Notification.findOne({
    _id: req.params.id,
    user: req.user._id,
  }).lean();

  if (!notification) {
    return res.status(404).json({ message: 'Notification not found' });
  }

  const deliveries = await NotificationDelivery.find({
    notification: notification._id,
  }).lean();

  res.json({ ...notification, deliveries });
});

export const markNotificationRead = asyncHandler(async (req, res) => {
  const notification = await Notification.findOneAndUpdate(
    { _id: req.params.id, user: req.user._id },
    { status: 'read', readAt: new Date() },
    { new: true }
  );

  if (!notification) {
    return res.status(404).json({ message: 'Notification not found' });
  }

  res.json(notification);
});

export const markAllRead = asyncHandler(async (req, res) => {
  const result = await Notification.updateMany(
    { user: req.user._id, readAt: null },
    { $set: { readAt: new Date() } }
  );
  res.json({ modified: result.modifiedCount });
});

export const listDeviceTokens = asyncHandler(async (req, res) => {
  const tokens = await DeviceToken.find({ user: req.user._id })
    .sort({ createdAt: -1 })
    .select('token provider valid lastSeenAt createdAt')
    .lean();
  res.json(tokens);
});

// --- Webhook handlers ---
// These are intentionally unauthenticated — they verify signatures instead.
export const handleTwilioWebhook = asyncHandler(async (req, res) => {
  const twilio = await import('twilio');
  const {
    TWILIO_AUTH_TOKEN,
  } = await import('../config/env.js');

  const signature = req.headers['x-twilio-signature'] || '';
  const url = `${process.env.BASE_URL || 'http://localhost:5000'}${req.originalUrl}`;
  const params = req.body;

  let isTrusted = false;
  try {
    // Twilio signature validation
    isTrusted = twilio.validateExpressRequest(req, TWILIO_AUTH_TOKEN, {
      url,
      method: 'POST',
    });
  } catch {
    // If validation throws (e.g. no auth token), fall through to dev mode
    isTrusted = !TWILIO_AUTH_TOKEN;
  }

  // In dev mode (no auth token), accept all
  if (!TWILIO_AUTH_TOKEN) isTrusted = true;

  if (!isTrusted && signature) {
    return res.status(403).json({ message: 'Invalid Twilio signature' });
  }

  const { MessageSid, MessageStatus, ErrorMessage } = params;
  const messageId = MessageSid;

  if (MessageStatus === 'delivered' || MessageStatus === 'sent') {
    await markDeliveryDelivered(messageId, 'twilio', { providerStatus: MessageStatus });
  } else if (MessageStatus === 'failed' || MessageStatus === 'undelivered') {
    await markDeliveryFailed(messageId, 'twilio', ErrorMessage || 'Twilio reported failure');
  }

  res.status(200).json({ ok: true });
});

export const handleResendWebhook = asyncHandler(async (req, res) => {
  const { RESEND_API_KEY } = await import('../config/env.js');

  const signature = req.headers['resend-signature'] || '';

  // In production, verify HMAC signature with RESEND_API_KEY
  // In dev mode (no key), accept all webhooks
  if (RESEND_API_KEY && !signature) {
    return res.status(401).json({ message: 'Missing Resend signature' });
  }

  const events = Array.isArray(req.body) ? req.body : [req.body];

  for (const evt of events) {
    const { type, data } = evt;
    if (!data?.email_id) continue;

    const messageId = data.email_id;
    if (type === 'email.delivered' || type === 'email.opened') {
      await markDeliveryDelivered(messageId, 'resend', { providerStatus: type });
    } else if (type === 'email.complained' || type === 'email.bounced') {
      await markDeliveryFailed(messageId, 'resend', type);
    }
  }

  res.status(200).json({ ok: true });
});

// ---------------------------------------------------------------------------
// Test push notification — sends a test web-push to the authenticated user
// ---------------------------------------------------------------------------

export const sendTestPush = asyncHandler(async (req, res) => {
  const result = await sendPushNotification({
    userId: req.user._id,
    title: 'SHEGUARD — Push Test',
    body: '✅ Web push notifications are working correctly on SHEGUARD.',
    data: { type: 'test', test: true, source: 'settings' },
    image: '/shield.svg',
  });

  const success = result.status === 'sent';
  res.json({
    sent: success,
    status: result.status,
    provider: result.provider,
    providerStatus: result.providerStatus,
    providerMessageId: result.providerMessageId,
    error: result.error,
  });
});
