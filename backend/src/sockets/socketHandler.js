import jwt from 'jsonwebtoken';
import { JWT_SECRET } from '../config/env.js';
import Guardian from '../models/Guardian.js';
import SafetyJourney from '../models/SafetyJourney.js';
import { startEscalationCron } from '../services/escalationService.js';
import { setIOInstance } from '../services/helpers/socketHelper.js';
import { addAuditEvent } from '../utils/auditLog.js';

let ioInstance = null;
const userSockets = new Map();
const guardianRooms = new Map();

export function initSocket(io) {
  ioInstance = io;
  setIOInstance(io);

  io.use((socket, next) => {
    const token = socket.handshake.auth?.token;
    if (!token) return next(new Error('Authentication required'));
    try {
      const decoded = jwt.verify(token, JWT_SECRET);
      socket.userId = decoded.id;
      next();
    } catch {
      next(new Error('Invalid or expired token'));
    }
  });

  io.on('connection', (socket) => {
    userSockets.set(socket.userId, socket.id);
    socket.join(`user:${socket.userId}`);
    socket.emit('connected', { userId: socket.userId });

    socket.on('join:guardian', async () => {
      // A guardian can only join guardian rooms for journeys where they
      // are an authorized linked guardian (linkedUser matches the socket user).
      const linkedGuardians = await Guardian.find({ linkedUser: socket.userId, active: true });
      const guardianIds = linkedGuardians.map((g) => g._id);
      const journeys = await SafetyJourney.find({ guardians: { $in: guardianIds } })
        .populate('user', 'name email')
        .select('name status destination expectedArrival lastCheckIn lastLocation');
      for (const j of journeys) {
        socket.join(`guardian:${j._id}`);
      }
      socket.emit('guardian:joined', { journeys: journeys.length });
    });

    socket.on('join:journey', async (journeyId) => {
      const journey = await SafetyJourney.findById(journeyId).select('user guardians');
      if (!journey) return;
      if (journey.user.toString() === socket.userId) {
        socket.join(`journey:${journeyId}`);
        return;
      }
      // Guardian authorization: must be a linked, active guardian on this journey
      const isGuardian = await Guardian.findOne({
        _id: { $in: journey.guardians },
        linkedUser: socket.userId,
        active: true,
      });
      if (isGuardian) {
        socket.join(`guardian:${journeyId}`);
      }
    });

    socket.on('disconnect', async () => {
      userSockets.delete(socket.userId);
      await addAuditEvent({ action: 'socket_disconnect', userId: socket.userId });
    });
  });

  startEscalationCron();
}

export function getIO() {
  return ioInstance;
}

export function notifyJourneyUpdate(journey, event = 'journey:updated') {
  if (!ioInstance) return;
  ioInstance.to(`journey:${journey._id}`).emit(event, {
    journeyId: journey._id,
    status: journey.status,
    lastCheckIn: journey.lastCheckIn,
    nextCheckIn: journey.nextCheckIn,
    lastLocation: journey.lastLocation,
  });
}

export async function notifyGuardians(journey, { type, payload }) {
  if (!ioInstance) return;
  const populated = await SafetyJourney.findById(journey._id)
    .populate('guardians')
    .select('guardians');
  if (!populated) return;
  for (const g of populated.guardians) {
    if (g.linkedUser) {
      ioInstance.to(`user:${g.linkedUser}`).emit(type, payload);
    }
  }
  ioInstance.to(`guardian:${journey._id}`).emit(type, payload);
}
