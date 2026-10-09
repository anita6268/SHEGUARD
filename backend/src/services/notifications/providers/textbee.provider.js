/**
 * TextBee SMS Provider Adapter
 *
 * Primary SMS provider using the official TextBee REST API.
 * Twilio (sms.provider.js) remains configured as an automatic fallback —
 * see sendSmsWithFallback() in notification.service.js.
 *
 * Official API docs: https://textbee.dev/docs/api-reference
 *   POST https://api.textbee.dev/api/v1/gateway/send-sms
 *   Header  : x-api-key: <TEXTBEE_API_KEY>
 *   Header  : Content-Type: application/json
 *   Body    : { "recipients": ["+E.164"], "message": "...", "deviceId": "<TEXTBEE_DEVICE_ID>" }
 *   Success : { "data": { "success": true, "message": "...", "smsBatchId": "<id>" } }
 *   Error   : { "success": false, "error": "<human-readable reason>" }
 *
 * Requires env:
 *   TEXTBEE_API_KEY   — TextBee API key (sent as x-api-key header, never logged)
 *   TEXTBEE_DEVICE_ID — The registered Android device ID that sends the SMS
 *   TEXTBEE_BASE_URL  — (optional) override for self-hosted instances; defaults to https://api.textbee.dev/api/v1
 */

import { normalizePhone } from './sms.provider.js';

let _textBeeConfigured = null;

/**
 * Check whether TextBee credentials are present in the environment.
 * @returns {boolean}
 */
export function isTextBeeConfigured() {
  if (_textBeeConfigured !== null) return _textBeeConfigured;
  _textBeeConfigured = !!(
    process.env.TEXTBEE_API_KEY &&
    process.env.TEXTBEE_DEVICE_ID
  );
  return _textBeeConfigured;
}

// Official TextBee REST API endpoint (overridable for self-hosted instances)
const TEXTBEE_BASE_URL =
  process.env.TEXTBEE_BASE_URL || 'https://api.textbee.dev/api/v1';

// 15-second timeout — balances responsiveness against slow cellular uplinks
const TEXTBEE_TIMEOUT_MS = 15000;

/**
 * Send a single SMS via the TextBee REST API.
 *
 * @param {Object} params
 * @param {string} params.to   — recipient phone number (normalized to E.164)
 * @param {string} params.body — message body (≤1600 chars)
 * @returns {Promise<{status, providerMessageId|null, providerStatus|null, error|null}>}
 */
export async function sendSMSTextBee({ to, body }) {
  if (!isTextBeeConfigured()) {
    return {
      status: 'not_configured',
      providerMessageId: null,
      providerStatus: null,
      error: 'TextBee SMS provider not configured',
    };
  }

  const normalizedTo = normalizePhone(to);
  if (!normalizedTo) {
    return {
      status: 'failed',
      providerMessageId: null,
      providerStatus: null,
      error: `Invalid phone number format`,
    };
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), TEXTBEE_TIMEOUT_MS);

  try {
    const response = await fetch(`${TEXTBEE_BASE_URL}/gateway/send-sms`, {
      method: 'POST',
      headers: {
        'x-api-key': process.env.TEXTBEE_API_KEY,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        recipients: [normalizedTo],
        message: body,
        deviceId: process.env.TEXTBEE_DEVICE_ID,
      }),
      signal: controller.signal,
    });

    const payload = await response.json();

    if (!response.ok) {
      // Non-2xx: TextBee error body may carry `error` or `message`
      const errMsg = payload?.error || payload?.message || `HTTP ${response.status}`;
      return {
        status: 'failed',
        providerMessageId: null,
        providerStatus: response.status,
        error: errMsg,
      };
    }

    // 2xx: check data.success
    if (payload?.data?.success === true) {
      return {
        status: 'sent',
        providerMessageId: payload.data.smsBatchId || null,
        providerStatus: payload.data.message || 'sent',
        error: null,
      };
    }

    // 2xx but success flag false
    const errMsg = payload?.error || payload?.message || 'TextBee rejected the request';
    return {
      status: 'failed',
      providerMessageId: null,
      providerStatus: payload?.error || 'rejected',
      error: errMsg,
    };
  } catch (err) {
    // AbortError → timeout; other errors → network/provider failure
    if (err.name === 'AbortError') {
      return {
        status: 'failed',
        providerMessageId: null,
        providerStatus: 'timeout',
        error: `TextBee API request timed out after ${TEXTBEE_TIMEOUT_MS}ms`,
      };
    }
    return {
      status: 'failed',
      providerMessageId: null,
      providerStatus: err?.code || null,
      error: err?.message || 'TextBee API request failed',
    };
  } finally {
    clearTimeout(timeoutId);
  }
}

export default { sendSMSTextBee, isTextBeeConfigured };
