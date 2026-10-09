import mongoose from 'mongoose';

const checkInSchema = new mongoose.Schema(
  {
    journey: { type: mongoose.Schema.Types.ObjectId, ref: 'SafetyJourney', required: true, index: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    status: {
      type: String,
      enum: ['safe', 'help', 'sos', 'missed'],
      required: true,
    },
    location: {
      lat: Number,
      lng: Number,
      accuracy: Number,
    },
    note: { type: String, default: '' },
  },
  { timestamps: true }
);

checkInSchema.index({ journey: 1, createdAt: 1 });

export default mongoose.model('CheckIn', checkInSchema);
