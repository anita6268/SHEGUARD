/**
 * Audit Log Utility
 * Structured audit logging for security-relevant events.
 */

import AuditLog from '../models/AuditLog.js';

/**
 * Write an audit log entry.
 *
 * @param {Object} params
 * @param {string} params.action — machine-readable action name
 * @param {string} [params.resource] — resource type (e.g. 'journey', 'emergency')
 * @param {ObjectId|string} [params.resourceId]
 * @param {ObjectId|string} [params.userId]
 * @param {Object} [params.req] — Express request (to extract IP + userAgent)
 * @param {Object} [params.meta] — additional structured data
 */
export async function addAuditEvent({ action, resource, resourceId, userId, req, meta = {} }) {
  try {
    const entry = {
      action,
      resource,
      resourceId,
      user: userId,
      meta,
    };

    if (req) {
      entry.ip = req.ip || req.headers['x-forwarded-for'] || req.socket?.remoteAddress;
      entry.userAgent = req.headers['user-agent'] || '';
    }

    await AuditLog.create(entry);
  } catch (err) {
    // Audit logging must never crash the main flow
    console.error('[audit] failed to write log:', err.message);
  }
}