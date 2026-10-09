import { addAuditEvent } from '../../utils/auditLog.js';

let ioInstance = null;

export function setIOInstance(io) {
  ioInstance = io;
}

export function getIOInstance() {
  return ioInstance;
}