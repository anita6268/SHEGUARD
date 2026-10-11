import mongoose from 'mongoose';

const journeyEventSchema = new mongoose.Schema(
  {
    journey: { type: mongoose.Schema.Types.ObjectId, ref: 'SafetyJourney', required: true, index: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    type: {
      type: String,
      enum: [
        'journey_created',
        'journey_started',
        'journey_updated',
        'checkin_required',
        'checkin_completed',
        'checkin_missed',
        'grace_period_started',
        'attention_needed',
        'guardian_notified',
        'help_requested',
        'sos_activated',
        'auto_escalation',
        'location_updated',
        'emergency_created',
        'emergency_resolved',
        'journey_completed',
        'journey_cancelled',
        'journey_resolved',
      ],
      required: true,
    },
    message: { type: String, default: '' },
    meta: { type: mongoose.Schema.Types.Mixed, default: {} },
  },
  { timestamps: true }
 );

journeyEventSchema.index({ journey: 1, createdAt: 1 });

export default mongoose.model('JourneyEvent', journeyEventSchema);
