/**
 * SMS Provider Adapter
 * Production-ready adapter for Twilio SMS.
 *
 * Requires env: TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_FROM_NUMBER
 */

import twilio from 'twilio';

let _client = null;
let _configured = null;

export function isConfigured() {
  if (_configured !== null) return _configured;
  const { TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_FROM_NUMBER } = process.env;
  _configured = !!(TWILIO_ACCOUNT_SID && TWILIO_AUTH_TOKEN && TWILIO_FROM_NUMBER);
  return _configured;
}

function getClient() {
  if (!isConfigured()) return null;
  if (!_client) {
    _client = twilio(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN);
  }
  return _client;
}

/**
 * Normalize a phone number to E.164 format where possible.
 * @param {string} phone — raw phone number that may contain formatting
 * @returns {string|null} E.164-formatted number (e.g. +14155551234) or null if invalid
 */
export function normalizePhone(phone) {
  if (!phone || typeof phone !== 'string') return null;
  const trimmed = phone.trim();
  if (!trimmed) return null;

  // Already E.164 (starts with +)
  if (trimmed.startsWith('+')) {
    const digits = trimmed.slice(1).replace(/\D/g, '');
    if (digits.length < 7 || digits.length > 15) return null;
    return '+' + digits;
  }

  // No + prefix — extract digits only
  const digits = trimmed.replace(/\D/g, '');
  if (digits.length < 7 || digits.length > 15) return null;

  // 10-digit number → assume US/Canada, prepend +1
  if (digits.length === 10) return '+1' + digits;
  // 11 digits starting with 1 → US number with country code
  if (digits.length === 11 && digits.startsWith('1')) return '+' + digits;
  // Otherwise prepend + and hope for the best (Twilio will validate)
  return '+' + digits;
}

/**
 * Send an SMS message.
 * @param {Object} params
 * @param {string} params.to  — phone number (will be normalized to E.164)
 * @param {string} params.body — message body (≤1600 chars)
 * @returns {Promise<{status, providerMessageId|null, providerStatus|null, error|null}>}
 */
export async function sendSMS({ to, body }) {
  if (!isConfigured()) {
    return { status: 'not_configured', providerMessageId: null, providerStatus: null, error: 'SMS provider not configured' };
  }

  const normalizedTo = normalizePhone(to);
  if (!normalizedTo) {
    return { status: 'failed', providerMessageId: null, providerStatus: null, error: `Invalid phone number format: ${to}` };
  }

  try {
    const client = getClient();
    const message = await client.messages.create({
      from: process.env.TWILIO_FROM_NUMBER,
      to: normalizedTo,
      body,
    });
    return {
      status: message.status === 'queued' ? 'queued' : 'sent',
      providerMessageId: message.sid,
      providerStatus: message.status,
      error: null,
    };
  } catch (err) {
    return {
      status: 'failed',
      providerMessageId: null,
      providerStatus: err?.code || null,
      error: err?.message || 'SMS send failed',
    };
  }
}

export { isConfigured as isSMSConfigured };
export default { sendSMS, isConfigured, normalizePhone };