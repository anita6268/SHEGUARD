import api from './api';
import { deviceService } from './authService';

let _vapidPublicKey = null;

// ---------------------------------------------------------------------------
// VAPID public key
// ---------------------------------------------------------------------------

export async function fetchVapidPublicKey() {
  if (_vapidPublicKey) return _vapidPublicKey;
  try {
    const res = await api.get('/health');
    const key = res.data?.features?.vapidPublicKey;
    if (key) {
      _vapidPublicKey = key;
      return key;
    }
  } catch {}
  // Fallback to env var exposed by Vite build
  const envKey = import.meta.env.VITE_VAPID_PUBLIC_KEY || import.meta.env.VITE_FCM_VAPID_KEY;
  if (envKey) {
    _vapidPublicKey = envKey;
    return envKey;
  }
  return null;
}

export function resetVapidCache() {
  _vapidPublicKey = null;
}

// ---------------------------------------------------------------------------
// Browser notification permission
// ---------------------------------------------------------------------------

/**
 * Request Notification API permission from the user.
 * Returns the permission string: 'granted' | 'denied' | 'default' | 'unsupported'
 */
export async function requestNotificationPermission() {
  if (!('Notification' in window)) {
    return 'unsupported';
  }
  return Notification.requestPermission();
}

// ---------------------------------------------------------------------------
// Current push status (read-only — does NOT re-subscribe)
// ---------------------------------------------------------------------------

/**
 * Inspect the current push-notification state without re-subscribing.
 * Returns a detailed status object the UI can render.
 */
export async function checkPushStatus() {
  const result = {
    supported: false,
    permission: 'unsupported',
    subscribed: false,
    backendConfigured: false,
    vapidAvailable: false,
    deviceRegistered: false,
    hasDeliveryError: false,
    lastError: null,
    status: 'not_supported',
    reason: null,
  };

  // 1. Feature support
  if (!('serviceWorker' in navigator) || !('PushManager' in window)) {
    result.reason = 'Service Worker or PushManager not supported';
    return result;
  }
  if (!('Notification' in window)) {
    result.supported = true;
    result.permission = 'unsupported';
    result.reason = 'Notifications API not available';
    return result;
  }

  result.supported = true;
  result.permission = Notification.permission;

  // 2. Backend / VAPID
  const pubKey = await fetchVapidPublicKey();
  result.vapidAvailable = !!pubKey;
  if (!pubKey) {
    result.reason = 'VAPID public key not configured on server';
    return result;
  }

  // 3. Permission gate
  if (result.permission === 'denied') {
    result.status = 'permission_denied';
    result.reason = 'Notification permission denied (check browser site settings)';
    return result;
  }
  if (result.permission !== 'granted') {
    result.status = 'permission_required';
    result.reason = 'Notification permission not yet granted';
    return result;
  }

  result.backendConfigured = true;

  // 4. Existing subscription?
  try {
    const sw = await navigator.serviceWorker.ready;
    const sub = await sw.pushManager.getSubscription();
    if (sub) {
      result.subscribed = true;
      result.status = 'subscribed';
      result.reason = null;
    } else {
      result.subscribed = false;
      result.status = 'not_subscribed';
      result.reason = 'Browser subscription missing — re-enable push below';
    }
  } catch (err) {
    result.status = 'error';
    result.reason = err.message || 'Failed to check subscription';
  }

  // 5. Backend DeviceToken presence + recent delivery errors
  try {
    const tokens = await deviceService.list();
    const webpushTokens = tokens.filter((t) => t.provider === 'webpush');
    result.deviceRegistered = webpushTokens.some((t) => t.valid);
    result.hasDeliveryError = webpushTokens.some((t) => !t.valid);
    if (result.hasDeliveryError) {
      result.lastError = 'A previously-registered push subscription is marked invalid (endpoint may have expired).';
    }
  } catch {
    // Not authenticated or endpoint unavailable — subscription state still valid from step 4
  }

    return result;
}

// ---------------------------------------------------------------------------
// Register / refresh push subscription (with permission flow)
// ---------------------------------------------------------------------------

export async function registerPushToken() {
  if (!('serviceWorker' in navigator) || !('PushManager' in window)) {
    return { supported: false, status: 'not_supported' };
  }

  // --- Permission gate — request if not yet granted ---
  if (!('Notification' in window)) {
    return { supported: true, status: 'not_supported', reason: 'Notifications API not available' };
  }
  if (Notification.permission !== 'granted') {
    const granted = await Notification.requestPermission();
    if (granted !== 'granted') {
      return {
        supported: true,
        status: 'permission_required',
        reason: `Permission ${granted} — click "Enable Push" and allow notifications`,
      };
    }
  }

  let pubKey = await fetchVapidPublicKey();
  if (!pubKey) {
    return { supported: true, status: 'not_configured', reason: 'No VAPID public key on server' };
  }

  try {
    const sw = await navigator.serviceWorker.ready;
    const existing = await sw.pushManager.getSubscription();
    if (existing) await existing.unsubscribe();

    const sub = await sw.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlB64ToUint8Array(pubKey),
    });

    const subscription = sub.toJSON();
    const deviceToken = await api.post('/devices/register', {
      token: sub.endpoint,
      provider: 'webpush',
      userAgent: navigator.userAgent,
      subscription,
    });

    return { supported: true, status: 'subscribed', token: sub.endpoint, subscription: sub, result: deviceToken.data };
  } catch (err) {
    let reason = err.message;
    let status = 'error';
    if (err.name === 'NotAllowedError') {
      status = 'permission_denied';
      reason = 'Browser blocked the push subscription (permission denied).';
    }
    return { supported: true, status, reason };
  }
}

// ---------------------------------------------------------------------------
// Convenience: full setup flow — check, request permission if needed, subscribe
// ---------------------------------------------------------------------------

export async function setupPushNotifications() {
  const status = await checkPushStatus();

  if (status.subscribed && status.permission === 'granted') {
    return status;
  }

  if (status.permission !== 'granted') {
    const perm = await requestNotificationPermission();
    if (perm !== 'granted') {
      return {
        ...status,
        permission: perm,
        status: perm === 'denied' ? 'permission_denied' : 'permission_required',
        reason: `Permission ${perm}`,
      };
    }
  }

  if (!status.subscribed) {
    return await registerPushToken();
  }

  return status;
}

export async function unregisterPushToken() {
  if (!('serviceWorker' in navigator)) return;
  try {
    const sw = await navigator.serviceWorker.ready;
    const sub = await sw.pushManager.getSubscription();
    if (sub) {
      await sub.unsubscribe();
      try {
        await api.delete(`/devices/${encodeURIComponent(sub.endpoint)}`);
      } catch {}
    }
  } catch {}
}

function urlB64ToUint8Array(base64String) {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) outputArray[i] = rawData.charCodeAt(i);
  return outputArray;
}

export default { fetchVapidPublicKey, registerPushToken, unregisterPushToken, setupPushNotifications, checkPushStatus, requestNotificationPermission, resetVapidCache };
