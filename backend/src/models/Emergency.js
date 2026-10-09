import mongoose from 'mongoose';

const emergencySchema = new mongoose.Schema(
  {
    journey: { type: mongoose.Schema.Types.ObjectId, ref: 'SafetyJourney', required: true, index: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    status: { type: String, enum: ['ACTIVE', 'RESOLVED'], default: 'ACTIVE', index: true },
    location: {
      lat: Number,
      lng: Number,
      accuracy: Number,
    },
    timeline: [
      {
        event: String,
        message: String,
        at: { type: Date, default: Date.now },
      },
    ],
    resolvedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

export default mongoose.model('Emergency', emergencySchema);
