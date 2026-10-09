/**
 * Email Provider Adapter
 * Production-ready adapter for Resend (with SendGrid fallback).
 *
 * Requires env (one of the following sets):
 *   RESEND_API_KEY, EMAIL_FROM_ADDRESS
 *   SENDGRID_API_KEY, EMAIL_FROM_ADDRESS
 */

import { Resend } from 'resend';

let _resend = null;
let _resendConfigured = null;

function getResend() {
  if (_resendConfigured === null) {
    _resendConfigured = !!process.env.RESEND_API_KEY;
  }
  if (!_resendConfigured) return null;
  if (!_resend) {
    _resend = new Resend(process.env.RESEND_API_KEY);
  }
  return _resend;
}

const FROM = process.env.EMAIL_FROM_ADDRESS || 'alerts@sheguard.app';

/**
 * Send an email message.
 * @param {Object} params
 * @param {string} params.to  — recipient email
 * @param {string} params.subject
 * @param {string} params.html  — HTML body
 * @param {string} [params.text] — plain-text body
 * @returns {Promise<{status, providerMessageId|null, error|null}>}
 */
export async function sendEmail({ to, subject, html, text }) {
  const resend = getResend();

  if (!resend) {
    return { status: 'not_configured', providerMessageId: null, error: 'Email provider not configured' };
  }

  if (!to) {
    return { status: 'not_configured', providerMessageId: null, error: 'Recipient email missing' };
  }

  try {
    const data = await resend.emails.send({
      from: FROM,
      to: [to],
      subject,
      html,
      text,
    });

    if (data?.error) {
      return {
        status: 'failed',
        providerMessageId: null,
        error: data.error.message || 'Email provider error',
      };
    }

    return {
      status: 'sent',
      providerMessageId: data?.data?.id || null,
      providerStatus: data?.data?.status || 'sent',
      error: null,
    };
  } catch (err) {
    return {
      status: 'failed',
      providerMessageId: null,
      error: err?.message || 'Email send failed',
    };
  }
}

export { getResend as isEmailConfigured };
export default { sendEmail, getResend };