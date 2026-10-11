import mongoose from 'mongoose';

export const JOURNEY_STATES = [
  'CREATED',
  'ACTIVE',
  'CHECK_IN_REQUIRED',
  'ATTENTION_NEEDED',
  'EMERGENCY',
  'COMPLETED',
  'CANCELLED',
  'RESOLVED',
];

const journeySchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    name: { type: String, required: true, trim: true },
    startLocation: { type: String, trim: true, default: '' },
    destination: { type: String, trim: true, required: true },
    expectedArrival: { type: Date, required: true },
    checkInIntervalMin: { type: Number, default: 20, min: 1 },
    note: { type: String, trim: true, default: '' },
    status: { type: String, enum: JOURNEY_STATES, default: 'CREATED', index: true },
    guardians: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Guardian' }],
    startedAt: { type: Date, default: null },
    completedAt: { type: Date, default: null },
    cancelledAt: { type: Date, default: null },
    lastCheckIn: { type: Date, default: null },
    nextCheckIn: { type: Date, default: null },
    lastLocation: {
      lat: { type: Number, default: null },
      lng: { type: Number, default: null },
      accuracy: { type: Number, default: null },
      updatedAt: { type: Date, default: null },
    },
    gracePeriodEnd: { type: Date, default: null },
    emergency: { type: mongoose.Schema.Types.ObjectId, ref: 'Emergency', default: null },
    attentionNeededAt: { type: Date, default: null },
    escalating: { type: Boolean, default: false, index: true },
  },
  { timestamps: true }
);

journeySchema.index({ user: 1, status: 1 });
journeySchema.index({ status: 1, emergency: 1, attentionNeededAt: 1, escalating: 1 });

export default mongoose.model('SafetyJourney', journeySchema);
