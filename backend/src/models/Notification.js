import mongoose from 'mongoose';

const notificationSchema = new mongoose.Schema(
  {
    journey: { type: mongoose.Schema.Types.ObjectId, ref: 'SafetyJourney', index: true, default: null },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    type: {
      type: String,
      enum: [
        'sos',
        'sos_resolved',
        'missed_checkin',
        'journey_started',
        'journey_completed',
        'guardian_invitation',
        'test',
      ],
      required: true,
    },
    title: { type: String, required: true },
    message: { type: String, required: true },
    channels: {
      type: [String],
      enum: ['socket', 'sms', 'email', 'push'],
      default: ['socket'],
    },
    status: {
      type: String,
      enum: ['queued', 'sent', 'delivered', 'failed', 'not_configured', 'read'],
      default: 'queued',
    },
    readAt: { type: Date, default: null },
    meta: { type: mongoose.Schema.Types.Mixed, default: {} },
  },
  { timestamps: true }
);

notificationSchema.index({ user: 1, createdAt: -1 });
notificationSchema.index({ type: 1, status: 1 });

export default mongoose.model('Notification', notificationSchema);