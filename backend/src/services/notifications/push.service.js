/**
 * Push Notification Service
 *
 * Supports two delivery channels:
 *   1. Web Push — uses the 'web-push' npm package and VAPID keys.
 *      Subscribed endpoints are stored in DeviceToken with provider='webpush'.
 *   2. Firebase Cloud Messaging (FCM) — uses 'firebase-admin' (if installed and configured).
 *
 * If neither channel is configured for the token type, returns "not_configured".
 *
 * Requires env (pick at least one):
 *   Web Push: VAPID_PUBLIC_KEY + VAPID_PRIVATE_KEY
 *   FCM:      FCM_SERVER_KEY or FIREBASE_ADMIN_KEY or GOOGLE_APPLICATION_CREDENTIALS
 */

import webpush from 'web-push';
import { VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VAPID_SUBJECT } from '../../config/env.js';
import DeviceToken from '../../models/DeviceToken.js';

// ---------------------------------------------------------------------------
// Web Push (VAPID) configuration
// ---------------------------------------------------------------------------

let _webPushConfigured = null;

export function isWebPushConfigured() {
  if (_webPushConfigured !== null) return _webPushConfigured;
  _webPushConfigured = !!process.env.VAPID_PUBLIC_KEY && !!process.env.VAPID_PRIVATE_KEY;
  if (_webPushConfigured) {
    webpush.setVapidDetails(VAPID_SUBJECT, VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY);
  }
  return _webPushConfigured;
}

// ---------------------------------------------------------------------------
// FCM (Firebase) configuration
// ---------------------------------------------------------------------------

let _fcmConfigured = null;

export function isFcmConfigured() {
  if (_fcmConfigured !== null) return _fcmConfigured;
  _fcmConfigured = !!(
    process.env.FCM_SERVER_KEY ||
    process.env.GOOGLE_APPLICATION_CREDENTIALS ||
    process.env.FIREBASE_ADMIN_KEY
  );
  return _fcmConfigured;
}

export function isPushConfigured() {
  return isFcmConfigured() || isWebPushConfigured();
}

let _admin = null;
let _adminInitialized = false;
let _adminInitErr = null;

async function getAdminApp() {
  if (!_adminInitialized) {
    _adminInitialized = true;
    try {
      const admin = await import('firebase-admin');
      let credential;
      if (process.env.GOOGLE_APPLICATION_CREDENTIALS) {
        credential = admin.credential.cert(process.env.GOOGLE_APPLICATION_CREDENTIALS);
      } else if (process.env.FIREBASE_ADMIN_KEY) {
        credential = admin.credential.cert(JSON.parse(process.env.FIREBASE_ADMIN_KEY));
      } else {
        credential = admin.credential.applicationDefault();
      }
      _admin = admin.initializeApp({ credential });
    } catch (err) {
      _adminInitErr = err;
      _admin = null;
    }
  }
  return _admin;
}

// ---------------------------------------------------------------------------
// Web Push sending
// ---------------------------------------------------------------------------

async function sendWebPush(subscription, payload, deviceTokenDoc) {
  if (!isWebPushConfigured()) {
    return { status: 'not_configured', provider: 'webpush', providerStatus: null, providerMessageId: null, error: 'VAPID keys not configured' };
  }
  try {
    const pushResponse = await webpush.sendNotification(subscription, JSON.stringify(payload));
    return {
      status: 'sent',
      provider: 'webpush',
      providerStatus: 'sent',
      providerMessageId: pushResponse?.body || null,
      error: null,
    };
  } catch (err) {
    const statusCode = err?.statusCode;
    const isExpired = statusCode === 410 || statusCode === 404;

    // When the push service returns 410 Gone or 404 Not Found,
    // the subscription endpoint is permanently invalid. Delete
    // the expired Web Push token from the database to prevent
    // future failed delivery attempts. FCM tokens are never
    // touched here — only webpush-provider documents.
    if (isExpired && deviceTokenDoc?._id) {
      try {
        await DeviceToken.deleteOne({ _id: deviceTokenDoc._id });
      } catch (cleanupErr) {
        // Log but do not override the original error response
        console.error('[push] Failed to delete expired web push token:', cleanupErr.message);
      }
    }

    return {
      status: isExpired ? 'not_configured' : 'failed',
      provider: 'webpush',
      providerStatus: statusCode ? `http_${statusCode}` : null,
      providerMessageId: null,
      error: isExpired
        ? `Subscription expired (HTTP ${statusCode}): token deleted from database`
        : (err?.message || 'Web push send failed'),
    };
  }
}

// ---------------------------------------------------------------------------
// FCM sending
// ---------------------------------------------------------------------------

async function sendFcm(tokens, message) {
  if (!isFcmConfigured()) {
    return { status: 'not_configured', provider: 'fcm', providerStatus: null, providerMessageId: null, error: 'FCM not configured' };
  }
  const app = await getAdminApp();
  if (!app) {
    return { status: 'not_configured', provider: 'fcm', providerStatus: null, providerMessageId: null, error: _adminInitErr?.message || 'FCM not initialized' };
  }
  try {
    const response = await app.messaging().sendEachForMulticast(message);
    const successCount = response.responses.filter((r) => r.success).length;
    const failureCount = response.responses.filter((r) => !r.success).length;
    response.responses.forEach((resp, idx) => {
      if (!resp.success && resp.error?.code === 'messaging/invalid-registration-token') {
        DeviceToken.updateOne({ token: tokens[idx] }, { valid: false, lastSeenAt: new Date() }).exec();
      }
    });
    if (successCount > 0) {
      return {
        status: 'sent',
        providerStatus: `success:${successCount} failure:${failureCount}`,
        providerMessageId: response.responses.find((r) => r.success)?.messageId || null,
        error: failureCount > 0 ? `${failureCount} token(s) failed` : null,
      };
    }
    return {
      status: 'failed',
      provider: 'fcm',
      providerStatus: `failure:${failureCount}`,
      providerMessageId: null,
      error: response.responses[0]?.error?.message || 'Push send failed',
    };
  } catch (err) {
    return {
      status: 'failed',
      provider: 'fcm',
      providerStatus: null,
      providerMessageId: null,
      error: err?.message || 'Push notification failed',
    };
  }
}

// ---------------------------------------------------------------------------
// Main entry point — handles both FCM and Web Push tokens
// ---------------------------------------------------------------------------

export async function sendPushNotification({ userId, title, body, data = {}, image }) {
  const tokens = await DeviceToken.find({ user: userId, valid: true }).select('token provider subscription');
  if (!tokens.length) {
    return { status: 'not_configured', providerStatus: 'no_tokens', providerMessageId: null, error: 'No device tokens registered' };
  }

  const fcmTokens = tokens.filter((t) => t.provider !== 'webpush').map((t) => t.token);
  const webpushTokenDocs = tokens.filter((t) => t.provider === 'webpush' && t.subscription);

  const dataStr = Object.entries(data).reduce((acc, [k, v]) => { acc[k] = String(v); return acc; }, {});

  let results = [];

  if (fcmTokens.length) {
    const fcmMsg = {
      notification: { title, body, ...(image && { image }) },
      tokens: fcmTokens,
      data: dataStr,
    };
    results.push(await sendFcm(fcmTokens, fcmMsg));
  }

  if (webpushTokenDocs.length) {
    const pushResults = await Promise.all(
      webpushTokenDocs.map((doc) => sendWebPush(doc.subscription, { title, body, data: dataStr }, doc))
    );
    results.push(...pushResults);
  }

  if (results.some((r) => r.status === 'sent')) return results.find((r) => r.status === 'sent');
  if (results.some((r) => r.status === 'failed')) return results.find((r) => r.status === 'failed');
  if (results.some((r) => r.status === 'not_configured')) return results.find((r) => r.status === 'not_configured');
  return { status: 'not_configured', providerStatus: null, providerMessageId: null, error: 'No delivery channel available' };
}

// ---------------------------------------------------------------------------
// Token management
// ---------------------------------------------------------------------------

export async function registerDeviceToken(userId, token, provider = 'fcm', userAgent = '', subscription = null) {
  const existing = await DeviceToken.findOne({ token });
  if (existing) {
    if (existing.user.toString() !== userId.toString()) {
      existing.user = userId;
    }
    existing.valid = true;
    existing.lastSeenAt = new Date();
    existing.userAgent = userAgent;
    if (subscription) existing.subscription = subscription;
    await existing.save();
    return existing;
  }
  return DeviceToken.create({ user: userId, token, provider, userAgent, valid: true, ...(subscription && { subscription }) });
}

export async function unregisterDeviceToken(userId, token) {
  return DeviceToken.updateOne({ user: userId, token }, { valid: false, lastSeenAt: new Date() }).exec();
}

export { sendWebPush };
export default { sendPushNotification, registerDeviceToken, unregisterDeviceToken, isPushConfigured, isWebPushConfigured, isFcmConfigured };