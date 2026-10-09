/**
 * Voice / Phone Call Provider Adapter
 * Production-ready adapter for Twilio Voice calls.
 *
 * Requires env: TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_FROM_NUMBER
 * Optional: TWILIO_VOICE_TWIML_URL (a publicly reachable TwiML URL)
 *
 * The caller must provide a TwiML URL that speaks a pre-recorded or
 * TwiML-generated message. SHEGUARD does NOT generate voice content.
 */

import twilio from 'twilio';

function isConfigured() {
  const { TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_FROM_NUMBER } = process.env;
  return !!(TWILIO_ACCOUNT_SID && TWILIO_AUTH_TOKEN && TWILIO_FROM_NUMBER);
}

let _client = null;

function getClient() {
  if (!isConfigured()) return null;
  if (!_client) {
    _client = twilio(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN);
  }
  return _client;
}

/**
 * Place a real outbound voice call via Twilio.
 * @param {Object} params
 * @param {string} params.to — E.164 phone number
 * @param {string} [params.twimlUrl] — publicly reachable TwiML URL
 * @param {string} [params.twiml] — inline TwiML (mutually exclusive with twimlUrl)
 * @returns {Promise<{status, providerCallId|null, error|null}>}
 */
export async function placeCall({ to, twimlUrl, twiml }) {
  if (!isConfigured()) {
    return { status: 'not_configured', providerCallId: null, error: 'Voice provider not configured' };
  }

  if (!to) {
    return { status: 'not_configured', providerCallId: null, error: 'Recipient phone number missing' };
  }

  try {
    const client = getClient();
    const callOpts = {
      from: process.env.TWILIO_FROM_NUMBER,
      to,
    };

    if (twimlUrl) {
      callOpts.url = twimlUrl;
    } else if (twiml) {
      callOpts.twiml = twiml;
    } else {
      return {
        status: 'failed',
        providerCallId: null,
        error: 'Either twimlUrl or twiml must be provided for outbound call',
      };
    }

    const call = await client.calls.create(callOpts);
    return {
      status: 'queued',
      providerCallId: call.sid,
      error: null,
    };
  } catch (err) {
    return {
      status: 'failed',
      providerCallId: null,
      error: err?.message || 'Voice call failed',
    };
  }
}

export { isConfigured as isVoiceConfigured };
export default { placeCall, isVoiceConfigured };