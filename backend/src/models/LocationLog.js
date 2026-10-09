import mongoose from 'mongoose';

const locationLogSchema = new mongoose.Schema(
  {
    journey: { type: mongoose.Schema.Types.ObjectId, ref: 'SafetyJourney', required: true, index: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    lat: { type: Number, required: true },
    lng: { type: Number, required: true },
    accuracy: { type: Number, default: null },
    source: { type: String, enum: ['browser', 'manual'], default: 'browser' },
  },
  { timestamps: true }
);

locationLogSchema.index({ journey: 1, createdAt: 1 });

export default mongoose.model('LocationLog', locationLogSchema);
